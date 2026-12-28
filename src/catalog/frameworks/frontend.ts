import { dedent, json } from "../../core/render";
import type { Framework } from "../../core/types";
import { lang } from "../../i18n";
import { bundlerTsconfig, gitignore, readme, viteConfig } from "./shared";

// TypeScript 6 (última versión con API JS): vue-tsc, svelte-check y Next aún dependen de ella.
const TS = "^6.0.0";

const indexHtml = (title: string, entry: string) => ({
  path: "index.html",
  content: dedent(`
    <!doctype html>
    <html lang="${lang}">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${title}</title>
      </head>
      <body>
        <div id="app"></div>
        <script type="module" src="${entry}"></script>
      </body>
    </html>
  `),
});

const vitePkg = (name: string, check: string, deps: Record<string, string>, devDeps: Record<string, string>) => ({
  path: "package.json",
  content: json({
    name,
    private: true,
    version: "0.0.0",
    type: "module",
    scripts: { dev: "vite", build: `${check} && vite build`, preview: "vite preview" },
    dependencies: deps,
    devDependencies: { vite: "^8.0.0", typescript: TS, ...devDeps },
  }),
});

export const react: Framework = {
  id: "react",
  name: "React + Vite",
  description: { es: "SPA con React 19, Vite y TypeScript", en: "SPA with React 19, Vite and TypeScript" },
  type: "frontend",
  srcDir: "src",
  pathAlias: "@/",
  files: (ctx) => [
    vitePkg(
      ctx.packageName,
      "tsc --noEmit",
      { react: "^19.0.0", "react-dom": "^19.0.0" },
      { "@vitejs/plugin-react": "^6.0.0", "@types/react": "^19.0.0", "@types/react-dom": "^19.0.0" },
    ),
    { path: "tsconfig.json", content: json(bundlerTsconfig({ jsx: "react-jsx", types: ["vite/client"] })) },
    viteConfig('import react from "@vitejs/plugin-react";', "react()"),
    indexHtml(ctx.packageName, "/src/main.tsx"),
    {
      path: "src/main.tsx",
      content: dedent(`
        import { StrictMode } from "react";
        import { createRoot } from "react-dom/client";
        import { App } from "./App";

        createRoot(document.getElementById("app")!).render(
          <StrictMode>
            <App />
          </StrictMode>,
        );
      `),
    },
    {
      path: "src/App.tsx",
      content: dedent(`
        export function App() {
          return <h1>${ctx.packageName}</h1>;
        }
      `),
    },
    gitignore(),
    readme(ctx, "React + Vite"),
  ],
};

export const vue: Framework = {
  id: "vue",
  name: "Vue + Vite",
  description: { es: "SPA con Vue 3, Vite y TypeScript", en: "SPA with Vue 3, Vite and TypeScript" },
  type: "frontend",
  srcDir: "src",
  pathAlias: "@/",
  files: (ctx) => [
    vitePkg(ctx.packageName, "vue-tsc --noEmit", { vue: "^3.5.0" }, { "@vitejs/plugin-vue": "^6.0.0", "vue-tsc": "^3.0.0" }),
    {
      path: "tsconfig.json",
      content: json(bundlerTsconfig({ jsx: "preserve", types: ["vite/client"] }, ["src/**/*.ts", "src/**/*.vue"])),
    },
    viteConfig('import vue from "@vitejs/plugin-vue";', "vue()"),
    indexHtml(ctx.packageName, "/src/main.ts"),
    {
      path: "src/main.ts",
      content: dedent(`
        import { createApp } from "vue";
        import App from "./App.vue";

        createApp(App).mount("#app");
      `),
    },
    {
      path: "src/App.vue",
      content: dedent(`
        <template>
          <h1>${ctx.packageName}</h1>
        </template>
      `),
    },
    gitignore(),
    readme(ctx, "Vue + Vite"),
  ],
};

export const svelte: Framework = {
  id: "svelte",
  name: "Svelte + Vite",
  description: { es: "SPA con Svelte 5, Vite y TypeScript", en: "SPA with Svelte 5, Vite and TypeScript" },
  type: "frontend",
  srcDir: "src",
  pathAlias: "@/",
  files: (ctx) => [
    vitePkg(
      ctx.packageName,
      "svelte-check",
      {},
      { svelte: "^5.0.0", "@sveltejs/vite-plugin-svelte": "^7.0.0", "svelte-check": "^4.0.0" },
    ),
    {
      path: "tsconfig.json",
      content: json(
        bundlerTsconfig({ types: ["vite/client", "svelte"], verbatimModuleSyntax: true }, ["src/**/*.ts", "src/**/*.svelte"]),
      ),
    },
    {
      path: "svelte.config.js",
      content: dedent(`
        import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";

        export default { preprocess: vitePreprocess() };
      `),
    },
    viteConfig('import { svelte } from "@sveltejs/vite-plugin-svelte";', "svelte()"),
    indexHtml(ctx.packageName, "/src/main.ts"),
    {
      path: "src/main.ts",
      content: dedent(`
        import { mount } from "svelte";
        import App from "./App.svelte";

        export default mount(App, { target: document.getElementById("app")! });
      `),
    },
    {
      path: "src/App.svelte",
      content: dedent(`
        <script lang="ts">
          const name = "${ctx.packageName}";
        </script>

        <h1>{name}</h1>
      `),
    },
    gitignore(),
    readme(ctx, "Svelte + Vite"),
  ],
};

/**
 * SolidJS 1.9: Solid 2 ya es `latest` en npm, pero su compilador (vite-plugin-solid 3, babel-preset-solid 2)
 * aún no es estable y el plugin estable solo admite Solid 1 (INC-024).
 */
export const solid: Framework = {
  id: "solid",
  name: "SolidJS + Vite",
  description: { es: "SPA con SolidJS, Vite y TypeScript", en: "SPA with SolidJS, Vite and TypeScript" },
  type: "frontend",
  srcDir: "src",
  pathAlias: "@/",
  files: (ctx) => [
    vitePkg(ctx.packageName, "tsc --noEmit", { "solid-js": "^1.9.0" }, { "vite-plugin-solid": "^2.11.0" }),
    {
      path: "tsconfig.json",
      content: json(bundlerTsconfig({ jsx: "preserve", jsxImportSource: "solid-js", types: ["vite/client"] })),
    },
    viteConfig('import solid from "vite-plugin-solid";', "solid()"),
    indexHtml(ctx.packageName, "/src/index.tsx"),
    {
      path: "src/index.tsx",
      content: dedent(`
        import { render } from "solid-js/web";
        import { App } from "./App";

        render(() => <App />, document.getElementById("app")!);
      `),
    },
    {
      path: "src/App.tsx",
      content: dedent(`
        export function App() {
          return <h1>${ctx.packageName}</h1>;
        }
      `),
    },
    gitignore(),
    readme(ctx, "SolidJS + Vite"),
  ],
};

/** Sin framework: Vite + TypeScript, con el DOM directamente. */
export const vanilla: Framework = {
  id: "vanilla",
  name: { es: "Vite + TypeScript (sin framework)", en: "Vite + TypeScript (no framework)" },
  description: {
    es: "SPA con Vite y TypeScript, sin framework de UI: trabajas directamente con el DOM",
    en: "SPA with Vite and TypeScript, no UI framework: you work with the DOM directly",
  },
  type: "frontend",
  srcDir: "src",
  pathAlias: "@/",
  files: (ctx) => [
    vitePkg(ctx.packageName, "tsc --noEmit", {}, {}),
    { path: "tsconfig.json", content: json(bundlerTsconfig({ types: ["vite/client"] })) },
    viteConfig(),
    indexHtml(ctx.packageName, "/src/main.ts"),
    {
      path: "src/main.ts",
      content: dedent(`
        const title = document.createElement("h1");
        title.textContent = "${ctx.packageName}";
        document.getElementById("app")?.append(title);
      `),
    },
    gitignore(),
    readme(ctx, "Vite + TypeScript"),
  ],
};

export const frontendFrameworks = [react, vue, svelte, solid, vanilla];
