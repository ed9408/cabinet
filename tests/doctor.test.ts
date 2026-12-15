import { describe, expect, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { doctorReport, type DoctorFacts } from "../src/commands/doctor";
import { classifyInstall } from "../src/core/install";
import { compareVersions } from "../src/core/runtime";
import { setLang } from "../src/i18n";

setLang("es");

describe("método de instalación", () => {
  test.each([
    ["/opt/homebrew/Cellar/cabinet/0.1.0/bin/cabinet", "/$bunfs/root/cabinet", "homebrew"],
    ["/usr/local/Cellar/cabinet/0.1.0/bin/cabinet", "/$bunfs/root/cabinet", "homebrew"],
    ["/home/linuxbrew/.linuxbrew/Cellar/cabinet/0.1.0/bin/cabinet", "/$bunfs/root/cabinet", "homebrew"],
    ["/Users/ana/.local/bin/cabinet", "/$bunfs/root/cabinet", "script"],
    ["C:\\Users\\ana\\AppData\\Local\\cabinet\\bin\\cabinet.exe", "B:\\~BUN\\root\\cabinet.exe", "script"],
    ["/usr/bin/node", "/usr/lib/node_modules/cabinet-cli/dist/npm/cli.js", "npm"],
    ["C:\\nodejs\\node.exe", "C:\\Users\\ana\\AppData\\Roaming\\npm\\node_modules\\cabinet-cli\\dist\\npm\\cli.js", "npm"],
    ["/Users/ana/.bun/bin/bun", "/Users/ana/.bun/install/global/node_modules/cabinet-cli/dist/npm/cli.js", "npm"],
    ["/Users/ana/.bun/bin/bun", "/Users/ana/code/cabinet/src/cli.ts", "source"],
  ] as const)("%s + %s → %s", (execPath, script, method) => {
    expect(classifyInstall(execPath, script).method).toBe(method);
  });
});

test("comparación de versiones", () => {
  expect(compareVersions("22.18.0", "22.18")).toBe(0);
  expect(compareVersions("22.9.0", "22.18")).toBeLessThan(0); // numérica, no alfabética
  expect(compareVersions("24.1.0", "22.18")).toBeGreaterThan(0);
});

describe("informe de doctor", () => {
  const base: DoctorFacts = {
    version: "0.2.0",
    platform: "darwin-arm64",
    install: { method: "homebrew", path: "/opt/homebrew/Cellar/cabinet/0.2.0/bin/cabinet" },
    lang: "es",
    langSource: "system",
    locale: "es_CO.UTF-8",
    tools: { bun: "1.4.4", node: "24.1.0", npm: "11.0.0", pnpm: "10.0.0", git: "2.54.0" },
    gitUser: { name: "Ana", email: "ana@example.com" },
    config: {},
    configPath: "/home/ana/.cabinet/config.json",
    configWarnings: [],
    templates: 0,
    templatesDir: "/home/ana/.cabinet/templates",
    templateWarnings: [],
  };
  const warnings = (f: Partial<DoctorFacts>) =>
    doctorReport({ ...base, ...f })
      .flatMap((s) => s.checks)
      .filter((c) => c.level === "warn")
      .map((c) => c.text);

  test("un entorno completo no tiene avisos", () => {
    expect(warnings({})).toEqual([]);
  });

  test("no muestra el correo de git (la salida se pega en reportes públicos)", () => {
    const text = JSON.stringify(doctorReport(base));
    expect(text).toContain("Ana");
    expect(text).not.toContain("ana@example.com");
  });

  test.each([
    ["node antiguo", { tools: { ...base.tools, node: "22.9.0" } }, "requieren Node ≥ 22.18"],
    ["sin node", { tools: { ...base.tools, node: undefined } }, "node no detectado"],
    ["sin gestores", { tools: { git: "2.54.0" } }, "ningún gestor de paquetes"],
    ["gestor preferido ausente", { tools: { ...base.tools, pnpm: undefined }, config: { pm: "pnpm" } }, "pm = pnpm"],
    ["git sin identidad", { gitUser: {} }, "el commit inicial fallará"],
    ["sin git", { tools: { ...base.tools, git: undefined } }, "git no detectado"],
    ["preferencias inválidas", { configWarnings: ["config.json: valor inválido"] }, "valor inválido"],
    ["plantilla inválida", { templateWarnings: ["Plantilla omitida x.json"] }, "Plantilla omitida"],
  ] as const)("%s → aviso", (_, facts, expected) => {
    expect(warnings(facts as Partial<DoctorFacts>).join("\n")).toContain(expected);
  });

  test("indica de dónde sale el idioma", () => {
    const lang = (f: Partial<DoctorFacts>) => doctorReport({ ...base, ...f })[1]!.checks[0]!.text;
    expect(lang({})).toContain("idioma del sistema (es_CO.UTF-8)");
    expect(lang({ langSource: "config" })).toContain("preferencia lang");
    expect(lang({ langSource: "env" })).toContain("CABINET_LANG");
  });
});

test("cabinet doctor se ejecuta de principio a fin", () => {
  const home = mkdtempSync(join(tmpdir(), "cabinet-doctor-"));
  const r = Bun.spawnSync(["bun", join(import.meta.dir, "../src/cli.ts"), "doctor"], {
    env: { ...process.env, CABINET_HOME: home, CABINET_LANG: "es" },
  });
  const out = r.stdout.toString();
  expect(r.exitCode).toBe(0);
  for (const section of ["Runtimes", "Gestores de paquetes", "Preferencias", "Plantillas"]) expect(out).toContain(section);
  expect(out).toContain("ejecutado desde el código fuente");
});
