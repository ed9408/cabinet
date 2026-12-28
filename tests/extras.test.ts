import { describe, expect, test } from "bun:test";
import { builtinArchitectures, builtinFrameworks } from "../src/catalog";
import { testRunner } from "../src/core/extras";
import { buildPlan } from "../src/core/generator";
import { Registry } from "../src/core/registry";
import type { GenerateOptions } from "../src/core/types";
import { setLang } from "../src/i18n";

setLang("es");
const registry = new Registry(builtinFrameworks, builtinArchitectures);
const plan = (opts: Partial<GenerateOptions>) =>
  buildPlan(registry, { name: "app", framework: "hono", arch: "clean", pm: "bun", ...opts });
const file = (p: ReturnType<typeof plan>, path: string) => p.files.find((f) => f.path === path)?.content;
const pkg = (p: ReturnType<typeof plan>) => JSON.parse(file(p, "package.json")!);

describe("linter y formateador", () => {
  test("Biome: biome.json, scripts y dependencia", () => {
    const p = plan({ lint: "biome" });
    expect(JSON.parse(file(p, "biome.json")!).linter.rules.recommended).toBe(true);
    expect(pkg(p).scripts).toMatchObject({ lint: "biome check", format: "biome check --write" });
    expect(pkg(p).devDependencies).toHaveProperty("@biomejs/biome");
  });

  test("Biome: Vue/Svelte sin falsos 'sin usar' y NestJS con decoradores en parámetros", () => {
    expect(JSON.parse(file(plan({ framework: "vue", arch: "fsd", lint: "biome" }), "biome.json")!).overrides).toBeDefined();
    const nest = JSON.parse(file(plan({ framework: "nestjs", lint: "biome" }), "biome.json")!);
    expect(nest.javascript.parser.unsafeParameterDecoratorsEnabled).toBe(true);
  });

  test.each([
    ["react", "fsd", "eslint-plugin-react-hooks"],
    ["vue", "fsd", "eslint-plugin-vue"],
    ["svelte", "fsd", "eslint-plugin-svelte"],
    ["solid", "fsd", "eslint-plugin-solid"],
    ["nextjs", "next-clean", "eslint-config-next"],
    ["nuxt", "nuxt-layers", "@nuxt/eslint-config"],
    ["express", "clean", "typescript-eslint"],
  ] as const)("ESLint + Prettier en %s", (framework, arch, plugin) => {
    const p = plan({ framework, arch, lint: "eslint" });
    expect(file(p, "eslint.config.mjs")).toBeDefined();
    expect(file(p, ".prettierrc.json")).toBeDefined();
    expect(pkg(p).devDependencies).toHaveProperty(plugin);
    expect(pkg(p).scripts.lint).toBe("eslint . && prettier --check .");
  });

  test("por defecto no se añade nada", () => {
    const p = plan({});
    expect(file(p, "biome.json")).toBeUndefined();
    expect(file(p, "eslint.config.mjs")).toBeUndefined();
    expect(pkg(p).scripts.lint).toBeUndefined();
  });
});

describe("tests", () => {
  test.each([
    ["bun", "bun", "bun"],
    ["node", "bun", "node"],
    ["hono", "bun", "bun"],
    ["hono", "npm", "vitest"],
    ["express", "pnpm", "vitest"],
    ["nestjs", "bun", "jest"],
    ["react", "bun", "vitest"],
    ["nextjs", "bun", "vitest"],
  ] as const)("%s con --pm %s → %s", (framework, pm, runner) => {
    expect(testRunner(registry.framework(framework), { projectName: "x", packageName: "x", pm })).toBe(runner);
  });

  test("con ejemplos se prueba el caso real; sin ellos, un test inicial", () => {
    expect(file(plan({ tests: true, examples: true }), "tests/users.test.ts")).toContain("rejects an invalid email");
    expect(file(plan({ tests: true }), "tests/example.test.ts")).toContain("Test inicial");
    expect(file(plan({ framework: "vue", arch: "fsd", tests: true, examples: true }), "tests/store.test.ts")).toContain(
      'from "../src/shared/lib/store"',
    );
  });

  test("Vitest fuera de Vite recibe el alias @/; Jest se configura en package.json", () => {
    expect(file(plan({ pm: "npm", tests: true }), "vitest.config.ts")).toContain('"@": fileURLToPath(new URL("./src"');
    expect(file(plan({ framework: "react", arch: "fsd", tests: true }), "vitest.config.ts")).toBeUndefined();
    const nest = pkg(plan({ framework: "nestjs", tests: true }));
    expect(nest.scripts.test).toBe("jest");
    expect(nest.jest.transform).toEqual({ "^.+\\.ts$": "ts-jest" });
  });

  test("Node sin framework: node --test con imports .ts", () => {
    const p = plan({ framework: "node", tests: true, examples: true });
    expect(pkg(p).scripts.test).toBe('node --test "tests/**/*.test.ts"');
    expect(file(p, "tests/users.test.ts")).toContain('from "../src/config/container.ts"');
  });
});

describe("monorepo, README y cabinet.json", () => {
  const mono = () =>
    plan({
      framework: "monorepo", arch: "monorepo-basic", lint: "biome", tests: true,
      web: { framework: "react", arch: "fsd" }, api: { framework: "hono", arch: "clean" },
    });

  test("la raíz ejecuta lint/format/test en cada app; cada app trae su configuración", () => {
    const p = mono();
    expect(pkg(p).scripts.lint).toContain("--filter './apps/*'");
    expect(file(p, "biome.json")).toBeUndefined();
    expect(file(p, "apps/web/biome.json")).toBeDefined();
    expect(file(p, "apps/api/tests/example.test.ts")).toBeDefined();
  });

  test("el README documenta los comandos y cabinet.json los guarda", () => {
    const p = plan({ lint: "eslint", tests: true });
    expect(file(p, "README.md")).toContain("## Calidad del código");
    expect(JSON.parse(file(p, "cabinet.json")!)).toMatchObject({ lint: "eslint", tests: true });
  });
});

describe("tests en SolidJS", () => {
  test("fija happy-dom: vite-plugin-solid pediría jsdom, que no funciona sobre Bun (INC-025)", () => {
    const p = plan({ framework: "solid", arch: "fsd", tests: true });
    expect(file(p, "vitest.config.ts")).toContain('environment: "happy-dom"');
    expect(pkg(p).devDependencies).toHaveProperty("happy-dom");
    expect(pkg(p).devDependencies).not.toHaveProperty("jsdom");
    expect(file(plan({ framework: "react", arch: "fsd", tests: true }), "vitest.config.ts")).toBeUndefined();
  });
});

describe("tests en Astro", () => {
  test("Vitest hereda la configuración de Astro: su tsconfig incluye todo y no tiene los tipos de Node", () => {
    const config = file(plan({ framework: "astro", arch: "astro-clean", tests: true }), "vitest.config.ts")!;
    expect(config).toContain("getViteConfig");
    expect(config).not.toContain("node:url");
  });
});
