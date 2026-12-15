import { createHash } from "node:crypto";
import { chmodSync, existsSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { open } from "node:fs/promises";
import { dirname, join } from "node:path";
import { t } from "../i18n";
import { cabinetHome } from "./config";
import type { InstallInfo } from "./install";
import { compareVersions } from "./runtime";
import { CabinetError } from "./types";

export const REPO = "ed9408/cabinet";
/** Base de las releases (configurable para pruebas o mirrors). */
export const releasesUrl = () => (process.env.CABINET_RELEASES_URL ?? `https://github.com/${REPO}/releases`).replace(/\/$/, "");

const DAY = 24 * 60 * 60 * 1000;
const cachePath = () => join(cabinetHome(), "update-check.json");

/** "https://github.com/o/r/releases/tag/v0.2.0" → "0.2.0". */
export function versionFromLocation(location: string | null): string | undefined {
  return location?.match(/\/tag\/v?(\d+\.\d+\.\d+[^/?#]*)/)?.[1];
}

export const isNewer = (latest: string | undefined, current: string): latest is string =>
  !!latest && compareVersions(latest.split("-")[0]!, current.split("-")[0]!) > 0;

/**
 * Última versión publicada. Usa la redirección de /releases/latest (una petición HEAD, sin el límite de
 * la API de GitHub). Devuelve undefined si no hay red o la respuesta no es la esperada.
 */
export async function fetchLatestVersion(timeoutMs = 3000): Promise<string | undefined> {
  try {
    const res = await fetch(`${releasesUrl()}/latest`, {
      method: "HEAD",
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
    });
    return versionFromLocation(res.headers.get("location"));
  } catch {
    return undefined;
  }
}

interface Cache {
  checkedAt: number;
  latest?: string;
}

function readCache(): Cache | undefined {
  try {
    const data = JSON.parse(readFileSync(cachePath(), "utf8"));
    return typeof data?.checkedAt === "number" ? data : undefined;
  } catch {
    return undefined;
  }
}

export function writeCache(latest: string | undefined, now = Date.now()) {
  try {
    writeFileSync(cachePath(), JSON.stringify({ checkedAt: now, latest }));
  } catch {
    // Sin permisos o sin carpeta: el aviso es opcional, no debe romper nada.
  }
}

/** Si conviene comprobar actualizaciones en esta ejecución. */
export function shouldCheckForUpdates(opts: {
  command: string | undefined;
  interactive: boolean;
  env: Record<string, string | undefined>;
  updates?: boolean;
}): boolean {
  if (!opts.interactive || opts.updates === false) return false;
  if (opts.env.CABINET_NO_UPDATE_CHECK || opts.env.CI) return false;
  // upgrade ya consulta por su cuenta; completion/__complete los ejecutan scripts.
  return !["upgrade", "completion", "__complete"].includes(opts.command ?? "");
}

/**
 * Devuelve la versión más nueva que `current`, si la hay. Consulta la red como mucho una vez al día;
 * el resto del tiempo usa el resultado guardado.
 */
export async function checkForUpdate(current: string, now = Date.now()): Promise<string | undefined> {
  const cache = readCache();
  let latest = cache?.latest;
  if (!cache || now - cache.checkedAt > DAY) {
    latest = await fetchLatestVersion(1500);
    writeCache(latest, now);
  }
  return isNewer(latest, current) ? latest : undefined;
}

export type Strategy =
  | { kind: "command"; command: string[] }
  | { kind: "binary"; asset: string }
  | { kind: "ephemeral" }
  | { kind: "source" }
  | { kind: "unsupported"; platform: string };

/** Nombre del ejecutable publicado para una plataforma (el mismo que genera scripts/build.ts). */
export function assetFor(platform: string, arch: string): string | undefined {
  const os = platform === "win32" ? "windows" : platform;
  const supported = ["darwin-arm64", "darwin-x64", "linux-arm64", "linux-x64", "windows-x64"];
  const id = `${os}-${arch}`;
  return supported.includes(id) ? `cabinet-${id}${os === "windows" ? ".exe" : ""}` : undefined;
}

/** Qué hacer para actualizar según cómo se instaló. Pura, para poder probarla. */
export function upgradeStrategy(install: InstallInfo, platform: string, arch: string): Strategy {
  const path = install.path.replace(/\\/g, "/");
  switch (install.method) {
    case "homebrew":
      return { kind: "command", command: ["brew", "upgrade", `${REPO.split("/")[0]}/cabinet/cabinet`] };
    case "npm":
      // npx/bunx ejecutan desde una caché temporal y ya descargan la última versión.
      if (/\/_npx\/|\/bunx-|\/\.bun\/install\/cache\//.test(path)) return { kind: "ephemeral" };
      if (path.includes("/.bun/install/global/")) return { kind: "command", command: ["bun", "add", "-g", "cabinet-cli@latest"] };
      if (/\/pnpm\//i.test(path)) return { kind: "command", command: ["pnpm", "add", "-g", "cabinet-cli@latest"] };
      return { kind: "command", command: ["npm", "install", "-g", "cabinet-cli@latest"] };
    case "script": {
      const asset = assetFor(platform, arch);
      return asset ? { kind: "binary", asset } : { kind: "unsupported", platform: `${platform}-${arch}` };
    }
    case "source":
      return { kind: "source" };
  }
}

async function download(url: string): Promise<Response> {
  const res = await fetch(url, { signal: AbortSignal.timeout(10 * 60 * 1000) });
  if (!res.ok || !res.body) throw new CabinetError(t.upgradeDownloadFailed(url, res.status));
  return res;
}

/**
 * Descarga el ejecutable de `version`, verifica su checksum y reemplaza `target`.
 * Se descarga junto al destino (misma carpeta y sistema de archivos) para que el reemplazo sea atómico.
 */
export async function replaceBinary(
  target: string,
  asset: string,
  version: string,
  onProgress?: (bytes: number, total: number) => void,
) {
  const base = `${releasesUrl()}/download/v${version}`;
  const tmp = `${target}.download`;

  const sums = await (await download(`${base}/checksums.txt`)).text();
  const expected = sums.split("\n").find((l) => l.trim().endsWith(` ${asset}`))?.split(/\s+/)[0];
  if (!expected) throw new CabinetError(t.upgradeNoChecksum(asset));

  let file;
  try {
    file = await open(tmp, "w", 0o755);
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code;
    if (code === "EACCES" || code === "EPERM") throw new CabinetError(t.upgradeNoPermission(dirname(target)));
    throw e;
  }
  const hash = createHash("sha256");
  try {
    const res = await download(`${base}/${asset}`);
    const total = Number(res.headers.get("content-length") ?? 0);
    let received = 0;
    for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
      hash.update(chunk);
      await file.write(chunk);
      received += chunk.length;
      onProgress?.(received, total);
    }
  } finally {
    await file.close();
  }
  if (hash.digest("hex") !== expected) {
    rmSync(tmp, { force: true });
    throw new CabinetError(t.upgradeChecksumMismatch(asset));
  }

  chmodSync(tmp, 0o755);
  if (process.platform === "win32") {
    // Windows no permite sobrescribir un .exe en ejecución, pero sí renombrarlo.
    rmSync(`${target}.old`, { force: true });
    renameSync(target, `${target}.old`);
  }
  renameSync(tmp, target);
}

/** En Windows, borra el ejecutable anterior que dejó un upgrade (ya no está en uso). */
export function cleanupOldBinary(target: string) {
  if (process.platform !== "win32") return;
  try {
    if (existsSync(`${target}.old`)) unlinkSync(`${target}.old`);
  } catch {
    // Sigue en uso o sin permisos: se intentará la próxima vez.
  }
}
