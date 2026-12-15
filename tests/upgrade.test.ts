import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { version as current } from "../package.json";
import {
  assetFor,
  checkForUpdate,
  isNewer,
  replaceBinary,
  shouldCheckForUpdates,
  upgradeStrategy,
  versionFromLocation,
} from "../src/core/update";
import { setLang } from "../src/i18n";

setLang("es");

// Servidor de releases falso: /latest redirige a la versión publicada y /download sirve los archivos.
const release = { version: "9.9.9", files: {} as Record<string, string>, hits: 0 };
const server = Bun.serve({
  port: 0,
  fetch(req) {
    const path = new URL(req.url).pathname;
    if (path === "/releases/latest") {
      release.hits++;
      return new Response(null, { status: 302, headers: { location: `/releases/tag/v${release.version}` } });
    }
    const file = path.match(/^\/releases\/download\/v[^/]+\/(.+)$/)?.[1];
    if (file && file in release.files) return new Response(release.files[file]);
    return new Response("not found", { status: 404 });
  },
});
afterAll(() => server.stop(true));
process.env.CABINET_RELEASES_URL = `${server.url.origin}/releases`;

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const tmp = () => mkdtempSync(join(tmpdir(), "cabinet-upgrade-"));

describe("versiones", () => {
  test("extrae la versión de la redirección de /releases/latest", () => {
    expect(versionFromLocation("https://github.com/ed9408/cabinet/releases/tag/v0.2.0")).toBe("0.2.0");
    expect(versionFromLocation("/releases/tag/v1.10.3")).toBe("1.10.3");
    expect(versionFromLocation(null)).toBeUndefined();
    expect(versionFromLocation("https://github.com/ed9408/cabinet/releases")).toBeUndefined();
  });

  test("compara de forma numérica", () => {
    expect(isNewer("0.10.0", "0.9.0")).toBe(true);
    expect(isNewer("0.1.0", "0.1.0")).toBe(false);
    expect(isNewer("0.1.0", "0.2.0")).toBe(false);
    expect(isNewer(undefined, "0.1.0")).toBe(false);
  });
});

describe("estrategia según la instalación", () => {
  const s = (method: "homebrew" | "script" | "npm" | "source", path: string, platform = "darwin", arch = "arm64") =>
    upgradeStrategy({ method, path }, platform, arch);

  test.each([
    ["homebrew", "/opt/homebrew/Cellar/cabinet/0.1.0/bin/cabinet", ["brew", "upgrade", "ed9408/cabinet/cabinet"]],
    ["npm", "/usr/lib/node_modules/cabinet-cli/dist/npm/cli.js", ["npm", "install", "-g", "cabinet-cli@latest"]],
    ["npm", "/Users/ana/.bun/install/global/node_modules/cabinet-cli/dist/npm/cli.js", ["bun", "add", "-g", "cabinet-cli@latest"]],
    ["npm", "/Users/ana/Library/pnpm/global/5/node_modules/cabinet-cli/dist/npm/cli.js", ["pnpm", "add", "-g", "cabinet-cli@latest"]],
  ] as const)("%s (%s) → %o", (method, path, command) => {
    expect(s(method, path)).toEqual({ kind: "command", command: [...command] });
  });

  test("npx y bunx no tienen nada que actualizar", () => {
    expect(s("npm", "/Users/ana/.npm/_npx/1a2b/node_modules/cabinet-cli/dist/npm/cli.js").kind).toBe("ephemeral");
    expect(s("npm", "/tmp/bunx-501-cabinet-cli@latest/node_modules/cabinet-cli/dist/npm/cli.js").kind).toBe("ephemeral");
  });

  test("script: el ejecutable de la plataforma; sin ejecutable publicado, no se puede", () => {
    expect(s("script", "/home/ana/.local/bin/cabinet", "linux", "x64")).toEqual({ kind: "binary", asset: "cabinet-linux-x64" });
    expect(assetFor("win32", "x64")).toBe("cabinet-windows-x64.exe");
    expect(s("script", "C:\\cabinet.exe", "win32", "arm64").kind).toBe("unsupported");
    expect(s("source", "/code/cabinet/src/cli.ts").kind).toBe("source");
  });
});

describe("aviso de nueva versión", () => {
  test("solo en terminales interactivas y si no está desactivado", () => {
    const base = { command: "list", interactive: true, env: {} };
    expect(shouldCheckForUpdates(base)).toBe(true);
    expect(shouldCheckForUpdates({ ...base, interactive: false })).toBe(false);
    expect(shouldCheckForUpdates({ ...base, updates: false })).toBe(false);
    expect(shouldCheckForUpdates({ ...base, env: { CI: "true" } })).toBe(false);
    expect(shouldCheckForUpdates({ ...base, env: { CABINET_NO_UPDATE_CHECK: "1" } })).toBe(false);
    for (const command of ["upgrade", "completion", "__complete"])
      expect(shouldCheckForUpdates({ ...base, command })).toBe(false);
  });

  beforeEach(() => {
    process.env.CABINET_HOME = tmp();
    release.hits = 0;
  });

  test("consulta la red como mucho una vez al día", async () => {
    const now = Date.now();
    expect(await checkForUpdate("0.1.0", now)).toBe("9.9.9");
    expect(await checkForUpdate("0.1.0", now + 60_000)).toBe("9.9.9"); // desde la caché
    expect(release.hits).toBe(1);
    await checkForUpdate("0.1.0", now + 25 * 60 * 60 * 1000); // pasado un día
    expect(release.hits).toBe(2);
  });

  test("no avisa si ya tienes la última", async () => {
    expect(await checkForUpdate("9.9.9")).toBeUndefined();
  });
});

describe("reemplazo del ejecutable (instalación por script)", () => {
  const asset = "cabinet-test";
  const setup = (content: string, checksum = sha(content)) => {
    release.files = { [asset]: content, "checksums.txt": `${checksum}  ${asset}\n` };
    const target = join(tmp(), "cabinet");
    writeFileSync(target, "VERSIÓN ANTIGUA", { mode: 0o755 });
    return target;
  };

  test("descarga, verifica el checksum y reemplaza", async () => {
    const target = setup("VERSIÓN NUEVA");
    await replaceBinary(target, asset, "9.9.9");
    expect(readFileSync(target, "utf8")).toBe("VERSIÓN NUEVA");
    if (process.platform !== "win32") expect(statSync(target).mode & 0o111).toBeTruthy();
    expect(existsSync(`${target}.download`)).toBe(false);
  });

  test("si el checksum no coincide, no toca el ejecutable", async () => {
    const target = setup("VERSIÓN MANIPULADA", sha("otra cosa"));
    await expect(replaceBinary(target, asset, "9.9.9")).rejects.toThrow(/checksum/);
    expect(readFileSync(target, "utf8")).toBe("VERSIÓN ANTIGUA");
    expect(existsSync(`${target}.download`)).toBe(false);
  });

  test("si falta el checksum, no actualiza", async () => {
    const target = setup("VERSIÓN NUEVA");
    release.files["checksums.txt"] = "";
    await expect(replaceBinary(target, asset, "9.9.9")).rejects.toThrow(/no incluye el checksum/);
    expect(readFileSync(target, "utf8")).toBe("VERSIÓN ANTIGUA");
  });
});

describe("cabinet upgrade (CLI)", () => {
  // Asíncrono: con spawnSync este proceso quedaría bloqueado y el servidor falso no podría responder.
  const cli = async (args: string[]) => {
    const proc = Bun.spawn(["bun", join(import.meta.dir, "../src/cli.ts"), ...args], {
      env: { ...process.env, CABINET_HOME: tmp(), CABINET_LANG: "es" },
      stdout: "pipe",
      stderr: "pipe",
    });
    const [out, err, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
    return { code, out: out + err };
  };

  test("--check informa de la nueva versión y de cómo actualizar", async () => {
    release.version = "9.9.9";
    const r = await cli(["upgrade", "--check"]);
    expect(r.code).toBe(0);
    expect(r.out).toContain(`${current} → 9.9.9`);
    expect(r.out).toContain("git pull"); // ejecutado desde el código fuente
  });

  test("con la última versión no hace nada", async () => {
    release.version = current;
    expect((await cli(["upgrade"])).out).toContain("Ya tienes la última versión");
  });
});
