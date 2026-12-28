import { t } from "../i18n";
import { dedent, json } from "./render";
import type { Architecture, Context, FileEntry, Framework } from "./types";

export const LINTERS = ["none", "biome", "eslint"] as const;
export type Linter = (typeof LINTERS)[number];

/** Qué se añade a un proyecto: archivos, scripts y dependencias de desarrollo (y campos extra del package.json). */
export interface Addition {
  files: FileEntry[];
  scripts: Record<string, string>;
  devDependencies: Record<string, string>;
  packageFields?: Record<string, unknown>;
}

type Flavor = "react" | "vue" | "svelte" | "solid" | "vanilla" | "astro" | "angular" | "next" | "nuxt" | "node";
const flavor = (fw: Framework): Flavor =>
  fw.id === "react" || fw.id === "vue" || fw.id === "svelte" || fw.id === "solid" || fw.id === "vanilla" || fw.id === "angular"
    ? fw.id
    : fw.id === "react-router"
      ? "react"
    : fw.id === "astro"
      ? "astro"
      : fw.id === "sveltekit"
      ? "svelte"
      : fw.id === "nextjs"
      ? "next"
      : fw.id === "nuxt"
        ? "nuxt"
        : // Frameworks personalizados: configuración genérica según el tipo (navegador o Node).
          fw.type === "frontend"
          ? "vanilla"
          : "node";

const IGNORED = ["dist", ".next", ".nuxt", ".output", ".svelte-kit", ".react-router", ".angular", "coverage", "next-env.d.ts"];
/** Carpetas generadas que solo existen en un framework: build/ es la salida de React Router y de SvelteKit (con adapter-node o adapter-static). */
const ignored = (fw: Framework) => [...IGNORED, ...(fw.id === "sveltekit" || fw.id === "react-router" ? ["build"] : [])];

// ── Linter y formateador ────────────────────────────────────────────────────

function biome(fw: Framework): Addition {
  const sfc = ["vue", "svelte", "nuxt", "astro"].includes(flavor(fw));
  return {
    files: [
      {
        path: "biome.json",
        content: json({
          $schema: "https://biomejs.dev/schemas/2.6.11/schema.json",
          files: { includes: ["**", ...ignored(fw).map((d) => `!**/${d}`)] },
          formatter: { indentStyle: "space", lineWidth: 100 },
          linter: { rules: { recommended: true } },
          assist: { actions: { source: { organizeImports: "on" } } },
          // NestJS usa decoradores en parámetros (@Param, @Body), que Biome solo admite con esta opción.
          ...(fw.id === "nestjs" && { javascript: { parser: { unsafeParameterDecoratorsEnabled: true } } }),
          // Vue, Svelte y Astro: Biome solo analiza el <script> o el frontmatter, así que no ve lo que usa la plantilla.
          ...(sfc && {
            overrides: [
              {
                includes: ["**/*.vue", "**/*.svelte", "**/*.astro"],
                linter: {
                  rules: {
                    style: { useConst: "off", useImportType: "off" },
                    correctness: { noUnusedVariables: "off", noUnusedImports: "off" },
                  },
                },
              },
            ],
          }),
        }),
      },
    ],
    scripts: { lint: "biome check", format: "biome check --write" },
    devDependencies: { "@biomejs/biome": "^2.6.0" },
  };
}

function eslintConfig(kind: Flavor, skip: string[]): string {
  const ignores = `globalIgnores(${JSON.stringify(skip)})`;
  if (kind === "next")
    return dedent(`
      import { defineConfig, globalIgnores } from "eslint/config";
      import nextVitals from "eslint-config-next/core-web-vitals";
      import nextTs from "eslint-config-next/typescript";
      import prettier from "eslint-config-prettier/flat";

      export default defineConfig([${ignores}, ...nextVitals, ...nextTs, prettier]);
    `);
  if (kind === "nuxt")
    return dedent(`
      import { createConfigForNuxt } from "@nuxt/eslint-config/flat";
      import prettier from "eslint-config-prettier/flat";

      export default createConfigForNuxt({ features: { typescript: true } }).append(
        { ignores: ${JSON.stringify(skip)} },
        prettier,
      );
    `);
  const browser = kind !== "node";
  const imports = [
    'import js from "@eslint/js";',
    'import { defineConfig, globalIgnores } from "eslint/config";',
    'import prettier from "eslint-config-prettier/flat";',
    kind === "angular" && 'import angular from "angular-eslint";',
    kind === "astro" && 'import astro from "eslint-plugin-astro";',
    kind === "react" && 'import reactHooks from "eslint-plugin-react-hooks";',
    kind === "solid" && 'import solid from "eslint-plugin-solid/configs/typescript";',
    kind === "svelte" && 'import svelte from "eslint-plugin-svelte";',
    kind === "vue" && 'import vue from "eslint-plugin-vue";',
    'import globals from "globals";',
    'import tseslint from "typescript-eslint";',
  ].filter(Boolean);
  const extra = {
    react: ['  reactHooks.configs.flat["recommended-latest"],'],
    vue: [
      '  vue.configs["flat/recommended"],',
      '  { files: ["**/*.vue"], languageOptions: { parserOptions: { parser: tseslint.parser } } },',
    ],
    svelte: [
      "  svelte.configs.recommended,",
      "  {",
      '    files: ["**/*.svelte", "**/*.svelte.ts"],',
      '    languageOptions: { parserOptions: { parser: tseslint.parser, extraFileExtensions: [".svelte"] } },',
      "  },",
    ],
    solid: ['  { files: ["**/*.{ts,tsx}"], ...solid },'],
    // Angular: reglas de TypeScript (también en las plantillas inline) y de las plantillas .html.
    angular: [
      '  { files: ["**/*.ts"], extends: [angular.configs.tsRecommended], processor: angular.processInlineTemplates },',
      '  { files: ["**/*.html"], extends: [angular.configs.templateRecommended] },',
    ],
    // Astro: el frontmatter y los endpoints se ejecutan en el servidor (globales de Node además de las del navegador).
    astro: ["  { languageOptions: { globals: { ...globals.node } } },", "  ...astro.configs.recommended,"],
    vanilla: [],
    node: [],
  }[kind];
  return [
    ...imports,
    "",
    "export default defineConfig([",
    `  ${ignores},`,
    "  js.configs.recommended,",
    "  tseslint.configs.recommended,",
    `  { languageOptions: { globals: { ...globals.${browser ? "browser" : "node"} } } },`,
    ...extra,
    "  prettier,",
    "]);",
    "",
  ].join("\n");
}

function eslintPrettier(fw: Framework): Addition {
  const kind = flavor(fw);
  const svelte = kind === "svelte";
  const devDependencies: Record<string, string> = {
    eslint: "^10.0.0",
    "eslint-config-prettier": "^10.0.0",
    prettier: "^3.0.0",
    ...(kind === "next"
      ? { "eslint-config-next": "^16.0.0" }
      : kind === "nuxt"
        ? { "@nuxt/eslint-config": "^1.0.0" }
        : { "@eslint/js": "^10.0.0", "typescript-eslint": "^8.0.0", globals: "^17.0.0" }),
    ...(kind === "react" && { "eslint-plugin-react-hooks": "^7.0.0" }),
    ...(kind === "solid" && { "eslint-plugin-solid": "^0.20.0" }),
    ...(kind === "astro" && { "eslint-plugin-astro": "^3.2.0", "prettier-plugin-astro": "^1.1.0" }),
    ...(kind === "angular" && { "angular-eslint": "^22.0.0" }),
    ...(kind === "vue" && { "eslint-plugin-vue": "^10.0.0" }),
    ...(svelte && { "eslint-plugin-svelte": "^3.0.0", "prettier-plugin-svelte": "^4.0.0" }),
  };
  return {
    files: [
      { path: "eslint.config.mjs", content: eslintConfig(kind, ignored(fw)) },
      {
        path: ".prettierrc.json",
        content: json({
          printWidth: 100,
          ...(svelte && {
            plugins: ["prettier-plugin-svelte"],
            overrides: [{ files: "*.svelte", options: { parser: "svelte" } }],
          }),
          ...(kind === "angular" && { overrides: [{ files: "*.html", options: { parser: "angular" } }] }),
          ...(kind === "astro" && {
            plugins: ["prettier-plugin-astro"],
            overrides: [{ files: "*.astro", options: { parser: "astro" } }],
          }),
        }),
      },
      { path: ".prettierignore", content: [...ignored(fw), "bun.lock", "pnpm-lock.yaml", "package-lock.json"].join("\n") + "\n" },
    ],
    scripts: { lint: "eslint . && prettier --check .", format: "prettier --write ." },
    devDependencies,
  };
}

export function linterAddition(linter: Linter, fw: Framework): Addition | undefined {
  if (linter === "biome") return biome(fw);
  if (linter === "eslint") return eslintPrettier(fw);
}

// ── Tests ───────────────────────────────────────────────────────────────────

type Runner = "bun" | "node" | "vitest" | "jest";

/** El runner propio de cada ecosistema. */
export function testRunner(fw: Framework, ctx: Context): Runner {
  if (fw.id === "bun" || fw.id === "elysia") return "bun";
  if (fw.id === "node") return "node";
  if (fw.id === "nestjs") return "jest";
  if (["hono", "express", "fastify"].includes(fw.id) && ctx.pm === "bun") return "bun";
  return "vitest";
}

const HEADER: Record<Exclude<Runner, "node">, string> = {
  bun: 'import { describe, expect, test } from "bun:test";',
  vitest: 'import { describe, expect, test } from "vitest";',
  jest: 'import { describe, expect, test } from "@jest/globals";',
};

/** Import desde tests/ (en la raíz) a un módulo de la app ("~/…" = raíz; si no, relativo a srcDir). */
function fromTests(fw: Framework, target: string): string {
  const path = target.startsWith("~/") ? target.slice(2) : `${fw.srcDir}/${target}`;
  return `../${path}${fw.relativeExtension ?? ""}`;
}

function testContent(runner: Runner, fw: Framework, arch: Architecture | undefined, examples: boolean): { name: string; content: string } {
  const spec = examples ? arch?.examples : undefined;
  const test = spec?.test ?? (spec?.http && !spec.http.nestModule ? { kind: "facade" as const, module: spec.http.facade } : undefined);

  if (runner === "node") {
    if (test?.kind === "facade")
      return {
        name: "users.test.ts",
        content: dedent(`
          import assert from "node:assert/strict";
          import { describe, test } from "node:test";
          import { createUser, getUser } from "${fromTests(fw, test.module)}";

          describe("users", () => {
            test("creates and finds a user", async () => {
              const user = await createUser({ name: "Ada", email: "ada@example.com" });
              const found = JSON.parse(JSON.stringify(await getUser(user.id)));
              assert.equal(found.name, "Ada");
              assert.equal(found.email, "ada@example.com");
            });

            test("rejects an invalid email", async () => {
              await assert.rejects(createUser({ name: "Ada", email: "nope" }));
            });
          });
        `),
      };
    return {
      name: "example.test.ts",
      content: dedent(`
        import assert from "node:assert/strict";
        import { test } from "node:test";

        // ${t.testPlaceholder}
        test("example", () => {
          assert.equal(1 + 1, 2);
        });
      `),
    };
  }

  const header = HEADER[runner];
  if (test?.kind === "facade")
    return {
      name: "users.test.ts",
      content: dedent(`
        ${header}
        import { createUser, getUser } from "${fromTests(fw, test.module)}";

        describe("users", () => {
          test("creates and finds a user", async () => {
            const user = await createUser({ name: "Ada", email: "ada@example.com" });
            // JSON: compares the data, whatever the class (entity, aggregate…) that holds it.
            expect(JSON.parse(JSON.stringify(await getUser(user.id)))).toMatchObject({
              name: "Ada",
              email: "ada@example.com",
            });
          });

          test("rejects an invalid email", async () => {
            await expect(createUser({ name: "Ada", email: "nope" })).rejects.toThrow();
          });
        });
      `),
    };
  if (test?.kind === "store")
    return {
      name: "store.test.ts",
      content: dedent(`
        ${header}
        import { createStore } from "${fromTests(fw, test.module)}";

        describe("store", () => {
          test("notifies subscribers until they unsubscribe", () => {
            const store = createStore(0);
            const seen: number[] = [];
            const unsubscribe = store.subscribe((value) => seen.push(value));
            store.set(1);
            unsubscribe();
            store.set(2);
            expect(seen).toEqual([0, 1]);
            expect(store.get()).toBe(2);
          });
        });
      `),
    };
  if (test?.kind === "nest-service")
    return {
      name: "users.test.ts",
      content: dedent(`
        ${header}
        import { BadRequestException } from "@nestjs/common";
        import { UsersService } from "${fromTests(fw, test.module)}";

        describe("UsersService", () => {
          test("creates and finds a user", () => {
            const users = new UsersService();
            const user = users.create({ name: "Ada", email: "ada@example.com" });
            expect(users.findOne(user.id)).toMatchObject({ name: "Ada", email: "ada@example.com" });
          });

          test("rejects an invalid email", () => {
            expect(() => new UsersService().create({ name: "Ada", email: "nope" })).toThrow(BadRequestException);
          });
        });
      `),
    };
  return {
    name: "example.test.ts",
    content: dedent(`
      ${header}

      // ${t.testPlaceholder}
      describe("example", () => {
        test("works", () => {
          expect(1 + 1).toBe(2);
        });
      });
    `),
  };
}

export function testsAddition(fw: Framework, arch: Architecture, ctx: Context, examples: boolean): Addition {
  const runner = testRunner(fw, ctx);
  const { name, content } = testContent(runner, fw, arch, examples);
  const files = [{ path: `tests/${name}`, content }];
  switch (runner) {
    case "bun":
      return { files, scripts: { test: "bun test" }, devDependencies: {} };
    case "node":
      return { files, scripts: { test: 'node --test "tests/**/*.test.ts"' }, devDependencies: {} };
    case "jest":
      return {
        files,
        scripts: { test: "jest" },
        devDependencies: { jest: "^30.0.0", "@jest/globals": "^30.0.0", "ts-jest": "^29.4.0" },
        packageFields: {
          jest: { testEnvironment: "node", testMatch: ["<rootDir>/tests/**/*.test.ts"], transform: { "^.+\\.ts$": "ts-jest" } },
        },
      };
    case "vitest": {
      // Fuera de Vite (Node, Next, Nuxt) Vitest no conoce el alias @/ del código que prueba: se le indica.
      // En React, Vue, Svelte y sin framework lo toma de vite.config.ts.
      const viteProject = ["react", "vue", "svelte", "solid", "vanilla", "sveltekit", "react-router"].includes(fw.id);
      // Astro: su tsconfig incluye todo el proyecto (astro check revisaría un config con node:url sin los tipos
      // de Node); getViteConfig hereda su configuración de Vite, alias incluido.
      if (fw.id === "astro")
        files.push({
          path: "vitest.config.ts",
          content: dedent(`
            /// <reference types="vitest/config" />
            import { getViteConfig } from "astro/config";

            export default getViteConfig({ test: {} });
          `),
        });
      else if (fw.pathAlias && !viteProject && flavor(fw) !== "nuxt")
        files.push({
          path: "vitest.config.ts",
          content: dedent(`
            import { fileURLToPath, URL } from "node:url";
            import { defineConfig } from "vitest/config";

            export default defineConfig({
              resolve: { alias: { "@": fileURLToPath(new URL("./${fw.srcDir}", import.meta.url)) } },
            });
          `),
        });
      // vite-plugin-solid activa por su cuenta el entorno jsdom de Vitest, que no está instalado y que no
      // funciona sobre Bun (usa una API de undici que Bun no tiene): se fija happy-dom (INC-025).
      if (fw.id === "solid")
        files.push({
          path: "vitest.config.ts",
          content: dedent(`
            import { defineConfig, mergeConfig } from "vitest/config";
            import viteConfig from "./vite.config";

            export default mergeConfig(viteConfig, defineConfig({ test: { environment: "happy-dom" } }));
          `),
        });
      // Vitest necesita Vite; los proyectos de Vite ya lo traen.
      return {
        files,
        scripts: { test: "vitest run" },
        devDependencies: { vitest: "^5.0.0", vite: "^8.0.0", ...(fw.id === "solid" && { "happy-dom": "^21.0.0" }) },
      };
    }
  }
}

/** Aplica una adición al package.json generado (scripts, dependencias y campos extra). */
export function applyToPackageJson(packageJson: string, add: Addition): string {
  const pkg = JSON.parse(packageJson);
  pkg.scripts = { ...pkg.scripts, ...add.scripts };
  pkg.devDependencies = { ...add.devDependencies, ...pkg.devDependencies };
  Object.assign(pkg, add.packageFields);
  return JSON.stringify(pkg, null, 2) + "\n";
}
