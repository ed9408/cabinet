import { dedent, json } from "../../core/render";
import type { Framework } from "../../core/types";
import { lang, t } from "../../i18n";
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
 * Angular 22 (standalone y sin zone.js, como la plantilla oficial). Su compilador exige TypeScript >=6.0 <6.1,
 * así que se fija `~6.0.0` (el `^6` del resto podría instalar una 6.1).
 */
export const angular: Framework = {
  id: "angular",
  name: "Angular",
  description: {
    es: "SPA con Angular (componentes standalone, signals y sin zone.js) y TypeScript",
    en: "SPA with Angular (standalone components, signals and zoneless) and TypeScript",
  },
  type: "frontend",
  srcDir: "src/app",
  pathAlias: "@/",
  files: (ctx) => [
    {
      path: "package.json",
      content: json({
        name: ctx.packageName,
        private: true,
        version: "0.0.0",
        scripts: { ng: "ng", dev: "ng serve", build: "ng build", watch: "ng build --watch --configuration development" },
        dependencies: {
          "@angular/common": "^22.3.0",
          "@angular/compiler": "^22.3.0",
          "@angular/core": "^22.3.0",
          "@angular/forms": "^22.3.0",
          "@angular/platform-browser": "^22.3.0",
          "@angular/router": "^22.3.0",
          rxjs: "~7.8.0",
          tslib: "^2.3.0",
        },
        devDependencies: {
          "@angular/build": "^22.3.0",
          "@angular/cli": "^22.3.0",
          "@angular/compiler-cli": "^22.3.0",
          typescript: "~6.0.0",
        },
      }),
    },
    {
      path: "angular.json",
      content: json({
        $schema: "./node_modules/@angular/cli/lib/config/schema.json",
        version: 1,
        cli: { packageManager: ctx.pm, analytics: false },
        newProjectRoot: "projects",
        projects: {
          [ctx.packageName]: {
            projectType: "application",
            root: "",
            sourceRoot: "src",
            prefix: "app",
            architect: {
              build: {
                builder: "@angular/build:application",
                options: { browser: "src/main.ts", tsConfig: "tsconfig.app.json", styles: ["src/styles.css"] },
                configurations: {
                  production: {
                    budgets: [
                      { type: "initial", maximumWarning: "500kB", maximumError: "1MB" },
                      { type: "anyComponentStyle", maximumWarning: "4kB", maximumError: "8kB" },
                    ],
                    outputHashing: "all",
                  },
                  development: { optimization: false, extractLicenses: false, sourceMap: true },
                },
                defaultConfiguration: "production",
              },
              serve: {
                builder: "@angular/build:dev-server",
                configurations: {
                  production: { buildTarget: `${ctx.packageName}:build:production` },
                  development: { buildTarget: `${ctx.packageName}:build:development` },
                },
                defaultConfiguration: "development",
              },
            },
          },
        },
      }),
    },
    {
      path: "tsconfig.json",
      content: json({
        compileOnSave: false,
        compilerOptions: {
          strict: true,
          noImplicitOverride: true,
          noPropertyAccessFromIndexSignature: true,
          noImplicitReturns: true,
          noFallthroughCasesInSwitch: true,
          skipLibCheck: true,
          isolatedModules: true,
          experimentalDecorators: true,
          importHelpers: true,
          target: "ES2022",
          module: "preserve",
          // Alias @/ → src/app (el builder de Angular lo resuelve desde aquí).
          paths: { "@/*": ["./src/app/*"] },
        },
        angularCompilerOptions: {
          enableI18nLegacyMessageIdFormat: false,
          strictInjectionParameters: true,
          strictInputAccessModifiers: true,
          strictTemplates: true,
        },
        files: [],
        references: [{ path: "./tsconfig.app.json" }],
      }),
    },
    {
      path: "tsconfig.app.json",
      content: json({ extends: "./tsconfig.json", compilerOptions: { types: [] }, include: ["src/**/*.ts"] }),
    },
    {
      path: "src/index.html",
      content: dedent(`
        <!doctype html>
        <html lang="${lang}">
          <head>
            <meta charset="utf-8" />
            <title>${ctx.packageName}</title>
            <base href="/" />
            <meta name="viewport" content="width=device-width, initial-scale=1" />
          </head>
          <body>
            <app-root></app-root>
          </body>
        </html>
      `),
    },
    { path: "src/styles.css", content: `/* ${t.angularStyles} */\n` },
    {
      path: "src/main.ts",
      content: dedent(`
        import { bootstrapApplication } from "@angular/platform-browser";
        import { App } from "./app/app";
        import { appConfig } from "./app/app.config";

        bootstrapApplication(App, appConfig).catch((err) => console.error(err));
      `),
    },
    {
      path: "src/app/app.config.ts",
      content: dedent(`
        import { type ApplicationConfig, provideBrowserGlobalErrorListeners } from "@angular/core";
        import { provideRouter } from "@angular/router";
        import { routes } from "./app.routes";

        export const appConfig: ApplicationConfig = {
          providers: [provideBrowserGlobalErrorListeners(), provideRouter(routes)],
        };
      `),
    },
    {
      path: "src/app/app.routes.ts",
      content: dedent(`
        import type { Routes } from "@angular/router";

        export const routes: Routes = [];
      `),
    },
    {
      path: "src/app/app.ts",
      content: dedent(`
        import { Component } from "@angular/core";
        import { RouterOutlet } from "@angular/router";

        @Component({
          selector: "app-root",
          imports: [RouterOutlet],
          template: \`
            <h1>{{ title }}</h1>
            <router-outlet />
          \`,
        })
        export class App {
          protected readonly title = "${ctx.packageName}";
        }
      `),
    },
    gitignore([".angular"]),
    readme(ctx, "Angular", ["dev", "build"]),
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

export const frontendFrameworks = [react, vue, svelte, solid, angular, vanilla];
