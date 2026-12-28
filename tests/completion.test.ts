import { describe, expect, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { builtinArchitectures, builtinFrameworks } from "../src/catalog";
import { complete, completeCommand, FILES } from "../src/core/complete";
import { completionScripts } from "../src/core/completion-scripts";
import { Registry } from "../src/core/registry";
import { setLang } from "../src/i18n";

setLang("es");
const registry = new Registry(builtinFrameworks, builtinArchitectures);
const values = (words: string[], current = "") => {
  const r = complete(registry, words, current);
  return r === FILES ? r : r.map((c) => c.value);
};

describe("sugerencias", () => {
  test("comandos y opciones globales", () => {
    expect(values([])).toEqual(["new", "add", "list", "templates", "config", "doctor", "completion", "help"]);
    expect(values([], "co")).toEqual(["config", "completion"]);
    expect(values([], "-")).toEqual(["--help", "--version"]);
  });

  test("las arquitecturas respetan la compatibilidad con el framework", () => {
    expect(values(["new", "app", "--framework", "hono", "--arch"])).toEqual([
      "layered", "clean", "hexagonal", "ddd", "vertical-slice",
    ]);
    expect(values(["new", "app", "-f", "nestjs", "-a"])).toContain("nest-modular");
    expect(values(["new", "app", "-f", "react", "-a"])).not.toContain("hexagonal");
  });

  test("--type filtra frameworks y arquitecturas", () => {
    expect(values(["new", "app", "-t", "frontend", "-f"])).toEqual(["react", "vue", "svelte", "solid", "angular", "vanilla"]);
    expect(values(["new", "app", "-t", "fullstack", "-a"])).not.toContain("fsd");
  });

  test("monorepo: web y api", () => {
    expect(values(["new", "m", "--web-framework"])).toEqual(["react", "vue", "svelte", "solid", "angular", "vanilla"]);
    expect(values(["new", "m", "--api-framework"])).not.toContain("react");
    expect(values(["new", "m", "--api-framework", "nestjs", "--api-arch"])).toContain("nest-modular");
  });

  test("opciones de new sin repetir las ya usadas", () => {
    const flags = values(["new", "app", "--git"], "--");
    expect(flags).toContain("--framework");
    expect(flags).not.toContain("--git");
    expect(values(["new", "app", "-f", "hono"], "--f")).toEqual(["--from"]); // -f equivale a --framework
  });

  test("valores de --pm, list, config y completion", () => {
    expect(values(["new", "app", "--pm"])).toEqual(["bun", "npm", "pnpm"]);
    expect(values(["list"])).toEqual(["frameworks", "archs"]);
    expect(values(["config", "set"])).toEqual(["pm", "git", "install", "commit", "lang", "updates", "rules", "examples", "lint", "tests"]);
    expect(values(["config", "set", "lang"])).toEqual(["es", "en"]);
    expect(values(["completion"])).toEqual(["bash", "zsh", "fish", "powershell"]);
  });

  test("templates validate completa archivos; el nombre del proyecto, nada", () => {
    expect(values(["templates", "validate"])).toBe(FILES);
    expect(values(["new"])).toEqual([]);
  });
});

describe("protocolo de __complete", () => {
  test("la palabra actual llega con el prefijo @ (PowerShell 5 descarta argumentos vacíos)", () => {
    expect(completeCommand(registry, ["new", "-f", "nestjs", "-a", "@nest"])).toBe(
      "nest-modular\tMonolito modular (NestJS)",
    );
    expect(completeCommand(registry, ["@"])).toContain("doctor");
  });
});

// Ejecuta el script real de cada shell con `cabinet` apuntando al código fuente.
const CLI = join(import.meta.dir, "../src/cli.ts");
const which = (cmd: string) => Bun.spawnSync(["sh", "-c", `command -v ${cmd}`]).exitCode === 0;
const runShell = (shell: string, script: string) => {
  const file = join(mkdtempSync(join(tmpdir(), "cabinet-compl-")), "t");
  writeFileSync(file, script);
  return Bun.spawnSync([shell, file], { env: { ...process.env, CABINET_LANG: "es" } }).stdout.toString().trim();
};

describe.skipIf(process.platform === "win32" || !which("bash"))("script de bash", () => {
  test("completa en bash real (también bash 3.2)", () => {
    const out = runShell(
      "bash",
      `cabinet() { bun "${CLI}" "$@"; }
${completionScripts.bash}
tab() { COMP_WORDS=("$@"); COMP_CWORD=$(( \${#COMP_WORDS[@]} - 1 )); _cabinet_complete; echo "\${COMPREPLY[*]}"; }
tab cabinet new app -f hono -a he
tab cabinet new app --pm ""`,
    );
    expect(out.split("\n")).toEqual(["hexagonal", "bun npm pnpm"]);
  });
});

describe.skipIf(process.platform === "win32" || !which("zsh"))("script de zsh", () => {
  test("pasa valor:descripción a _describe", () => {
    const out = runShell(
      "zsh",
      `cabinet() { bun "${CLI}" "$@"; }
compdef() { :; }
_describe() { print -r -- "\${(j:|:)\${(P)4}}"; }
${completionScripts.zsh}
words=(cabinet new app -f vue -a fs); CURRENT=7; _cabinet`,
    );
    expect(out).toBe("fsd:Feature-Sliced Design");
  });
});
