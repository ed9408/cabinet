import { dedent, json } from "../../core/render";
import type { Context, Framework } from "../../core/types";
import { lang, t } from "../../i18n";
import { gitignore, readme } from "./shared";

const TS = "^6.0.0";

export const nextjs: Framework = {
  id: "nextjs",
  name: "Next.js",
  description: {
    es: "React full stack con App Router, Server Components y Route Handlers",
    en: "Full-stack React with App Router, Server Components and Route Handlers",
  },
  type: "fullstack",
  srcDir: "src",
  pathAlias: "@/",
  files: (ctx) => [
    {
      path: "package.json",
      content: json({
        name: ctx.packageName,
        private: true,
        version: "0.0.0",
        scripts: { dev: "next dev", build: "next build", start: "next start" },
        dependencies: { next: "^16.0.0", react: "^19.0.0", "react-dom": "^19.0.0" },
        devDependencies: {
          "@types/node": "^24.0.0",
          "@types/react": "^19.0.0",
          "@types/react-dom": "^19.0.0",
          typescript: TS,
        },
      }),
    },
    {
      path: "tsconfig.json",
      content: json({
        compilerOptions: {
          target: "ES2022",
          lib: ["dom", "dom.iterable", "esnext"],
          allowJs: true,
          skipLibCheck: true,
          strict: true,
          noEmit: true,
          esModuleInterop: true,
          module: "esnext",
          moduleResolution: "bundler",
          resolveJsonModule: true,
          isolatedModules: true,
          jsx: "react-jsx",
          incremental: true,
          plugins: [{ name: "next" }],
          paths: { "@/*": ["./src/*"] },
        },
        include: ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
        exclude: ["node_modules"],
      }),
    },
    {
      path: "next.config.ts",
      content: dedent(`
        import type { NextConfig } from "next";

        const nextConfig: NextConfig = {};

        export default nextConfig;
      `),
    },
    {
      path: "src/app/layout.tsx",
      content: dedent(`
        import type { ReactNode } from "react";

        export const metadata = { title: "${ctx.packageName}" };

        export default function RootLayout({ children }: { children: ReactNode }) {
          return (
            <html lang="${lang}">
              <body>{children}</body>
            </html>
          );
        }
      `),
    },
    {
      path: "src/app/page.tsx",
      content: dedent(`
        export default function Home() {
          return <h1>${ctx.packageName}</h1>;
        }
      `),
    },
    gitignore([".next", "next-env.d.ts", "*.tsbuildinfo"]),
    readme(ctx, "Next.js", ["dev", "build", "start"]),
  ],
};

export const nuxt: Framework = {
  id: "nuxt",
  name: "Nuxt",
  description: { es: "Vue full stack con Nuxt 4 (app/ + server/ con Nitro)", en: "Full-stack Vue with Nuxt 4 (app/ + server/ with Nitro)" },
  type: "fullstack",
  srcDir: "app",
  pathAlias: "@/", // alias de serie de Nuxt hacia app/
  files: (ctx) => [
    {
      path: "package.json",
      content: json({
        name: ctx.packageName,
        private: true,
        version: "0.0.0",
        type: "module",
        scripts: { dev: "nuxt dev", build: "nuxt build", preview: "nuxt preview", postinstall: "nuxt prepare" },
        dependencies: { nuxt: "^4.0.0", vue: "^3.5.0" },
        devDependencies: { typescript: TS },
      }),
    },
    {
      path: "tsconfig.json",
      content: json({
        files: [],
        references: ["app", "server", "shared", "node"].map((k) => ({ path: `./.nuxt/tsconfig.${k}.json` })),
      }),
    },
    {
      path: "nuxt.config.ts",
      content: dedent(`
        export default defineNuxtConfig({
          compatibilityDate: "2026-12-01",
          devtools: { enabled: true },
        });
      `),
    },
    {
      path: "app/app.vue",
      content: dedent(`
        <template>
          <NuxtPage />
        </template>
      `),
    },
    {
      path: "app/pages/index.vue",
      content: dedent(`
        <template>
          <h1>${ctx.packageName}</h1>
        </template>
      `),
    },
    gitignore([".nuxt", ".output", ".data"]),
    readme(ctx, "Nuxt", ["dev", "build", "preview"]),
  ],
};

const workspaceScript = (ctx: Context, script: string) =>
  ({
    bun: `bun run --filter '*' ${script}`,
    npm: `npm run ${script} --workspaces --if-present`,
    pnpm: `pnpm -r --parallel ${script}`,
  })[ctx.pm];

/**
 * SvelteKit 3: la configuración va en vite.config.ts y `$lib` ya no existe; se usa el import de subruta
 * `#lib` de package.json, que TypeScript solo resuelve con la extensión `.js` (`#lib/domain/user.js`).
 */
export const sveltekit: Framework = {
  id: "sveltekit",
  name: "SvelteKit",
  description: {
    es: "Svelte full stack con rutas por archivos, carga de datos en servidor y endpoints (+server.ts)",
    en: "Full-stack Svelte with file-based routes, server-side data loading and endpoints (+server.ts)",
  },
  type: "fullstack",
  srcDir: "src/lib",
  pathAlias: "#lib/",
  aliasExtension: () => ".js",
  files: (ctx) => [
    {
      path: "package.json",
      content: json({
        name: ctx.packageName,
        private: true,
        version: "0.0.0",
        type: "module",
        imports: { "#lib": "./src/lib/index.js", "#lib/*": "./src/lib/*" },
        scripts: {
          dev: "vite dev",
          build: "svelte-kit sync && svelte-check --tsconfig ./tsconfig.json && vite build",
          preview: "vite preview",
          prepare: "svelte-kit sync || echo ''",
          check: "svelte-kit sync && svelte-check --tsconfig ./tsconfig.json",
        },
        devDependencies: {
          "@sveltejs/adapter-auto": "^10.0.0",
          "@sveltejs/kit": "^3.7.0",
          "@sveltejs/vite-plugin-svelte": "^7.0.0",
          svelte: "^5.0.0",
          "svelte-check": "^4.0.0",
          typescript: TS,
          vite: "^8.0.0",
        },
      }),
    },
    {
      path: "tsconfig.json",
      content: json({ extends: "$app/tsconfig", compilerOptions: { strict: true }, include: ["src", "vite.config.ts"] }),
    },
    {
      path: "vite.config.ts",
      content: dedent(`
        import adapter from "@sveltejs/adapter-auto";
        import { sveltekit } from "@sveltejs/kit/vite";
        import { defineConfig } from "vite";

        export default defineConfig({
          plugins: [
            sveltekit({
              // ${t.sveltekitAdapterHint}
              adapter: adapter(),
            }),
          ],
        });
      `),
    },
    {
      path: "src/app.html",
      content: dedent(`
        <!doctype html>
        <html lang="${lang}">
          <head>
            <meta charset="utf-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1" />
            %sveltekit.head%
          </head>
          <body data-sveltekit-preload-data="hover">
            <div style="display: contents">%sveltekit.body%</div>
          </body>
        </html>
      `),
    },
    {
      path: "src/app.d.ts",
      content: dedent(`
        // https://svelte.dev/docs/kit/types#app.d.ts
        declare global {
          namespace App {
            // interface Error {}
            // interface Locals {}
            // interface PageData {}
          }
        }

        export {};
      `),
    },
    { path: "src/lib/index.ts", content: `// ${t.sveltekitLibIndex}\nexport {};\n` },
    {
      path: "src/routes/+page.svelte",
      content: dedent(`
        <h1>${ctx.packageName}</h1>
      `),
    },
    gitignore([".svelte-kit", "build"]),
    readme(ctx, "SvelteKit", ["dev", "build", "preview"]),
  ],
};

/** Astro 7 full stack: adaptador de Node en modo standalone para endpoints y páginas renderizadas en servidor. */
export const astro: Framework = {
  id: "astro",
  name: "Astro",
  description: {
    es: "Sitios y apps con Astro: páginas .astro, islas de componentes y endpoints en servidor (@astrojs/node)",
    en: "Sites and apps with Astro: .astro pages, component islands and server endpoints (@astrojs/node)",
  },
  type: "fullstack",
  srcDir: "src",
  pathAlias: "@/",
  files: (ctx) => [
    {
      path: "package.json",
      content: json({
        name: ctx.packageName,
        private: true,
        version: "0.0.0",
        type: "module",
        scripts: {
          dev: "astro dev",
          build: "astro check && astro build",
          preview: "astro preview",
          start: `${ctx.pm === "bun" ? "bun" : "node"} dist/server/entry.mjs`,
          astro: "astro",
        },
        dependencies: { astro: "^7.5.0", "@astrojs/node": "^11.2.0" },
        devDependencies: { "@astrojs/check": "^0.9.0", typescript: TS },
      }),
    },
    {
      path: "astro.config.mjs",
      content: dedent(`
        // @ts-check
        import node from "@astrojs/node";
        import { defineConfig } from "astro/config";

        // ${t.astroAdapterHint}
        export default defineConfig({ adapter: node({ mode: "standalone" }) });
      `),
    },
    {
      path: "tsconfig.json",
      content: json({
        extends: "astro/tsconfigs/strict",
        include: [".astro/types.d.ts", "**/*"],
        exclude: ["dist"],
        compilerOptions: { paths: { "@/*": ["./src/*"] } },
      }),
    },
    {
      path: "src/pages/index.astro",
      content: dedent(`
        ---
        const title = "${ctx.packageName}";
        ---

        <html lang="${lang}">
          <head>
            <meta charset="utf-8" />
            <meta name="viewport" content="width=device-width" />
            <title>{title}</title>
          </head>
          <body>
            <h1>{title}</h1>
          </body>
        </html>
      `),
    },
    gitignore([".astro"]),
    readme(ctx, "Astro", ["dev", "build", "start"]),
  ],
};

export const monorepo: Framework = {
  id: "monorepo",
  name: "Monorepo (workspaces)",
  description: {
    es: "apps/web + apps/api + packages/shared; eliges framework y arquitectura para cada app",
    en: "apps/web + apps/api + packages/shared; pick a framework and architecture for each app",
  },
  type: "fullstack",
  srcDir: ".",
  composite: true,
  files: (ctx) => [
    {
      path: "package.json",
      content: json({
        name: ctx.projectName,
        private: true,
        version: "0.0.0",
        workspaces: ["apps/*", "packages/*"],
        scripts: { dev: workspaceScript(ctx, "dev"), build: workspaceScript(ctx, "build") },
      }),
    },
    ...(ctx.pm === "pnpm"
      ? [{ path: "pnpm-workspace.yaml", content: 'packages:\n  - "apps/*"\n  - "packages/*"\n' }]
      : []),
    {
      path: "packages/shared/package.json",
      content: json({
        name: `${ctx.projectName}-shared`,
        private: true,
        version: "0.0.0",
        type: "module",
        exports: { ".": "./src/index.ts" },
      }),
    },
    {
      path: "packages/shared/src/index.ts",
      content: dedent(`
        /** ${t.sharedComment} */
        export interface HealthStatus {
          status: "ok" | "error";
        }
      `),
    },
    gitignore(),
    readme(ctx, "Monorepo"),
  ],
};

export const fullstackFrameworks = [nextjs, nuxt, sveltekit, astro, monorepo];
