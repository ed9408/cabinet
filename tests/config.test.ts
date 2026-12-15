import { describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadConfig, parseConfigValue, saveConfig } from "../src/core/config";
import { defaultPackageManager } from "../src/core/runtime";
import { setLang } from "../src/i18n";

setLang("es");

const tmp = () => mkdtempSync(join(tmpdir(), "cabinet-config-"));
const CLI = join(import.meta.dir, "../src/cli.ts");

/** Ejecuta la CLI real con una carpeta de datos aislada (no toca ~/.cabinet). */
function cli(home: string, args: string[], env: Record<string, string> = {}) {
  const r = Bun.spawnSync(["bun", CLI, ...args], {
    cwd: home,
    // Idioma del "sistema" fijado por completo: LC_ALL tiene prioridad sobre LANG, y algunos equipos
    // (p. ej. los macOS de GitHub Actions) definen LC_ALL=en_US.UTF-8 (INC-017).
    env: { ...process.env, CABINET_HOME: home, CABINET_LANG: "", LC_ALL: "es_ES.UTF-8", LC_MESSAGES: "", LANG: "es_ES.UTF-8", ...env },
  });
  return { code: r.exitCode, out: r.stdout.toString() + r.stderr.toString() };
}

describe("preferencias: lectura y validación", () => {
  test("convierte y valida valores", () => {
    expect(parseConfigValue("pm", "pnpm")).toBe("pnpm");
    expect(parseConfigValue("git", "true")).toBe(true);
    expect(parseConfigValue("install", "false")).toBe(false);
    expect(() => parseConfigValue("pm", "yarn")).toThrow(/Valor inválido/);
    expect(() => parseConfigValue("git", "si")).toThrow(/Valor inválido/);
    expect(() => parseConfigValue("color", "rojo")).toThrow(/desconocida/);
  });

  test("guarda y vuelve a leer", () => {
    const path = join(tmp(), "sub", "config.json");
    saveConfig({ pm: "npm", git: true, lang: "en" }, path);
    expect(loadConfig(path)).toEqual({ config: { pm: "npm", git: true, lang: "en" }, warnings: [] });
  });

  test("sin archivo no hay preferencias ni avisos", () => {
    expect(loadConfig(join(tmp(), "no-existe.json"))).toEqual({ config: {}, warnings: [] });
  });

  test("un JSON roto se ignora con un aviso", () => {
    const path = join(tmp(), "config.json");
    writeFileSync(path, "{ roto");
    const { config, warnings } = loadConfig(path);
    expect(config).toEqual({});
    expect(warnings[0]).toContain("no es un JSON válido");
  });

  test("las claves inválidas se descartan sin perder las válidas", () => {
    const path = join(tmp(), "config.json");
    writeFileSync(path, JSON.stringify({ pm: "yarn", git: false, color: "rojo" }));
    const { config, warnings } = loadConfig(path);
    expect(config).toEqual({ git: false });
    expect(warnings).toHaveLength(2);
  });

  test("el gestor preferido solo se usa si está instalado", () => {
    expect(defaultPackageManager(new Set(["bun", "pnpm"]), "pnpm")).toBe("pnpm");
    expect(defaultPackageManager(new Set(["bun"]), "pnpm")).toBe("bun");
    expect(defaultPackageManager(new Set(["npm"]), undefined)).toBe("npm");
  });
});

describe("cabinet config (CLI)", () => {
  test("set / get / list / unset", () => {
    const home = tmp();
    expect(cli(home, ["config", "set", "git", "true"]).code).toBe(0);
    expect(cli(home, ["config", "get", "git"]).out.trim()).toBe("true");
    expect(cli(home, ["config", "list"]).out).toContain("sin definir");
    expect(JSON.parse(readFileSync(join(home, "config.json"), "utf8"))).toEqual({ git: true });

    cli(home, ["config", "unset", "git"]);
    expect(cli(home, ["config", "get", "git"]).out.trim()).toBe("");
  });

  test("rechaza claves y valores inválidos", () => {
    const home = tmp();
    const bad = cli(home, ["config", "set", "pm", "yarn"]);
    expect(bad.code).toBe(1);
    expect(bad.out).toContain("Opciones: bun, npm, pnpm");
    expect(cli(home, ["config", "set", "color", "rojo"]).code).toBe(1);
  });

  test("la preferencia de idioma se aplica, pero CABINET_LANG tiene prioridad", () => {
    const home = tmp();
    cli(home, ["config", "set", "lang", "en"]);
    expect(cli(home, ["--help"]).out).toContain("Interactive wizard");
    expect(cli(home, ["--help"], { CABINET_LANG: "es" }).out).toContain("Asistente interactivo");
  });

  test("con -y, cabinet new usa las preferencias git/install", () => {
    const home = tmp();
    cli(home, ["config", "set", "git", "true"]);
    const r = cli(home, ["new", "demo", "-f", "bun", "-a", "clean", "-y"]);
    expect(r.code).toBe(0);
    expect(r.out).toContain("Inicializando git");
    // Un flag explícito gana a la preferencia.
    const r2 = cli(home, ["new", "demo2", "-f", "bun", "-a", "clean", "-y", "--no-git"]);
    expect(r2.out).not.toContain("Inicializando git");
  });
});
