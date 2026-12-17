import { describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { version } from "../package.json";
import { builtinArchitectures, builtinFrameworks } from "../src/catalog";
import { complete, FILES } from "../src/core/complete";
import { buildPlan } from "../src/core/generator";
import { Registry } from "../src/core/registry";
import { exampleTemplate, validateTemplate } from "../src/core/user-templates";
import type { Architecture } from "../src/core/types";
import { setLang } from "../src/i18n";

setLang("es");
const registry = new Registry(builtinFrameworks, builtinArchitectures);
const tmp = () => mkdtempSync(join(tmpdir(), "cabinet-from-"));
const projectFile = (plan: ReturnType<typeof buildPlan>) =>
  JSON.parse(plan.files.find((f) => f.path === "cabinet.json")!.content);

describe("cabinet.json", () => {
  test("describe la estructura del proyecto y la versión de cabinet", () => {
    const plan = buildPlan(registry, { name: "api", framework: "hono", arch: "hexagonal", pm: "npm" });
    expect(projectFile(plan)).toEqual({ cabinet: version, name: "api", framework: "hono", arch: "hexagonal", pm: "npm", rules: true, examples: false, lint: "none", tests: false });
  });

  test("en un monorepo incluye web y api, solo en la raíz", () => {
    const plan = buildPlan(registry, {
      name: "shop", framework: "monorepo", arch: "monorepo-basic", pm: "bun",
      web: { framework: "vue", arch: "fsd" }, api: { framework: "bun", arch: "clean" },
    });
    expect(projectFile(plan)).toMatchObject({ web: { framework: "vue", arch: "fsd" }, api: { framework: "bun", arch: "clean" } });
    expect(plan.files.filter((f) => f.path.endsWith("cabinet.json")).map((f) => f.path)).toEqual(["cabinet.json"]);
    const doc = (p: string) => plan.files.find((f) => f.path === p)!.content;
    expect(doc("ARCHITECTURE.md")).toContain("--from cabinet.json");
    expect(doc("apps/web/ARCHITECTURE.md")).not.toContain("--from cabinet.json");
  });

  test("marca las plantillas personalizadas", () => {
    const custom = validateTemplate(exampleTemplate("mi-arq"), "/x/mi-arq.json");
    const reg = new Registry(builtinFrameworks, [...builtinArchitectures, (custom as { arch: Architecture }).arch]);
    const plan = buildPlan(reg, { name: "s", framework: "express", arch: "mi-arq", pm: "bun" });
    expect(projectFile(plan).customTemplates).toEqual(["mi-arq"]);
  });

  test("--from completa rutas de archivo", () => {
    expect(complete(registry, ["new", "app", "--from"], "")).toBe(FILES);
  });
});

describe("cabinet new --from (CLI)", () => {
  const cli = (cwd: string, args: string[]) => {
    const r = Bun.spawnSync(["bun", join(import.meta.dir, "../src/cli.ts"), ...args], {
      cwd,
      env: { ...process.env, CABINET_HOME: cwd, CABINET_LANG: "es", CABINET_NO_UPDATE_CHECK: "1" },
    });
    return { code: r.exitCode, out: r.stdout.toString() + r.stderr.toString() };
  };
  const read = (dir: string, file: string) => JSON.parse(readFileSync(join(dir, file), "utf8"));

  test("reproduce el proyecto; el nombre y los flags se pueden cambiar", () => {
    const dir = tmp();
    cli(dir, ["new", "a", "-f", "express", "-a", "ddd", "--pm", "npm", "-y"]);
    expect(cli(dir, ["new", "b", "--from", "a/cabinet.json", "-y"]).code).toBe(0);
    expect(read(dir, "b/cabinet.json")).toMatchObject({ name: "b", framework: "express", arch: "ddd", pm: "npm" });

    cli(dir, ["new", "c", "--from", "a/cabinet.json", "--pm", "bun", "-y"]);
    expect(read(dir, "c/cabinet.json").pm).toBe("bun"); // el flag gana al archivo
    expect(read(dir, "c/package.json").scripts.start).toBe("bun dist/index.js");
  });

  test("sin nombre, usa el del archivo", () => {
    const dir = tmp();
    writeFileSync(join(dir, "cfg.json"), JSON.stringify({ name: "desde-archivo", framework: "bun", arch: "clean" }));
    expect(cli(dir, ["new", "--from", "cfg.json", "-y"]).code).toBe(0);
    expect(read(dir, "desde-archivo/cabinet.json").name).toBe("desde-archivo");
  });

  test("errores claros: archivo inexistente, JSON roto, campos inválidos", () => {
    const dir = tmp();
    expect(cli(dir, ["new", "x", "--from", "nope.json", "-y"]).out).toContain("No se encontró el archivo nope.json");
    writeFileSync(join(dir, "roto.json"), "{ roto");
    expect(cli(dir, ["new", "x", "--from", "roto.json", "-y"]).out).toContain("no es un JSON válido");
    writeFileSync(join(dir, "malo.json"), JSON.stringify({ framework: 5 }));
    const r = cli(dir, ["new", "x", "--from", "malo.json", "-y"]);
    expect(r.code).toBe(1);
    expect(r.out).toContain("no es una configuración de cabinet válida");
  });

  test("avisa de versiones más nuevas y campos desconocidos; falla si falta una plantilla personalizada", () => {
    const dir = tmp();
    writeFileSync(
      join(dir, "cfg.json"),
      JSON.stringify({ cabinet: "99.0.0", framework: "hono", arch: "mi-arq", pm: "bun", customTemplates: ["mi-arq"], extra: 1 }),
    );
    const r = cli(dir, ["new", "x", "--from", "cfg.json", "-y"]);
    expect(r.code).toBe(1);
    expect(r.out).toContain("lo generó cabinet 99.0.0");
    expect(r.out).toContain("campos que esta versión no conoce: extra");
    expect(r.out).toContain("plantillas personalizadas que no tienes instaladas: mi-arq");
  });
});
