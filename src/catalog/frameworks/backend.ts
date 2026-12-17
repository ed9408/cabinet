import { dedent, json } from "../../core/render";
import type { Context, FileEntry, Framework } from "../../core/types";
import { t } from "../../i18n";
import { gitignore, readme } from "./shared";

const TS = "^6.0.0";

/** Sin framework: servidor HTTP nativo de Bun (Bun.serve). */
export const bunServe: Framework = {
  id: "bun",
  name: { es: "Bun (sin framework)", en: "Bun (no framework)" },
  description: {
    es: "Servidor HTTP nativo con Bun.serve, sin dependencias de ejecución",
    en: "Native HTTP server with Bun.serve, no runtime dependencies",
  },
  type: "backend",
  runtime: "bun",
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
          dev: "bun --watch src/index.ts",
          build: "tsc --noEmit && bun build src/index.ts --target=bun --outdir dist",
          start: "bun dist/index.js",
        },
        devDependencies: { "@types/bun": "latest", typescript: TS },
      }),
    },
    {
      path: "tsconfig.json",
      content: json({
        compilerOptions: {
          target: "ESNext",
          lib: ["ESNext"],
          module: "Preserve",
          moduleResolution: "bundler",
          types: ["bun"],
          // Bun resuelve este alias de forma nativa, al ejecutar y al empaquetar.
          paths: { "@/*": ["./src/*"] },
          allowImportingTsExtensions: true,
          verbatimModuleSyntax: true,
          strict: true,
          skipLibCheck: true,
          noEmit: true,
        },
        include: ["src"],
      }),
    },
    {
      path: "src/index.ts",
      content: dedent(`
        const server = Bun.serve({
          port: Number(process.env.PORT ?? 3000),
          routes: {
            "/health": Response.json({ status: "ok" }),
          },
          fetch: () => new Response("Not Found", { status: 404 }),
          // ${t.httpsHint}: tls: { key: Bun.file("key.pem"), cert: Bun.file("cert.pem") },
        });

        console.log(\`${t.serverListening} \${server.url}\`);
      `),
    },
    gitignore(),
    readme(ctx, "Bun", ["dev", "build", "start"]),
  ],
};

/** Sin framework: módulo node:http, ejecutando TypeScript con el type stripping nativo de Node (≥ 22.18). */
export const nodeHttp: Framework = {
  id: "node",
  name: { es: "Node.js (sin framework)", en: "Node.js (no framework)" },
  description: {
    es: "Servidor con node:http y TypeScript nativo de Node (≥ 22.18), sin dependencias de ejecución",
    en: "Server with node:http and Node's native TypeScript support (≥ 22.18), no runtime dependencies",
  },
  type: "backend",
  runtime: "node",
  srcDir: "src",
  noAliasReason: {
    es: "Node.js no resuelve los alias de `tsconfig` de forma nativa. Si los necesitas, usa los [subpath imports](https://nodejs.org/api/packages.html#subpath-imports) de `package.json` (`#…`).",
    en: "Node.js does not resolve `tsconfig` aliases natively. If you need them, use `package.json` [subpath imports](https://nodejs.org/api/packages.html#subpath-imports) (`#…`).",
  },
  files: (ctx) => [
    {
      path: "package.json",
      content: json({
        name: ctx.packageName,
        private: true,
        version: "0.0.0",
        type: "module",
        engines: { node: ">=22.18" },
        scripts: { dev: "node --watch src/index.ts", build: "tsc", start: "node dist/index.js" },
        devDependencies: { "@types/node": "^24.0.0", typescript: TS },
      }),
    },
    {
      path: "tsconfig.json",
      content: json({
        compilerOptions: {
          target: "ES2023",
          module: "NodeNext",
          moduleResolution: "NodeNext",
          types: ["node"],
          // Solo sintaxis que Node puede eliminar; los imports relativos usan .ts y tsc los reescribe a .js.
          erasableSyntaxOnly: true,
          verbatimModuleSyntax: true,
          rewriteRelativeImportExtensions: true,
          outDir: "dist",
          rootDir: "src",
          strict: true,
          skipLibCheck: true,
        },
        include: ["src"],
      }),
    },
    {
      path: "src/index.ts",
      content: dedent(`
        import { createServer } from "node:http";
        import { handler } from "./handler.ts";

        // ${t.httpsHint}: import { createServer } from "node:https" → createServer({ key, cert }, handler)
        const port = Number(process.env.PORT ?? 3000);
        createServer(handler).listen(port, () => {
          console.log(\`${t.serverListening} http://localhost:\${port}\`);
        });
      `),
    },
    {
      path: "src/handler.ts",
      content: dedent(`
        import type { IncomingMessage, ServerResponse } from "node:http";

        export function handler(req: IncomingMessage, res: ServerResponse) {
          if (req.method === "GET" && req.url === "/health") {
            res.writeHead(200, { "content-type": "application/json" });
            res.end(JSON.stringify({ status: "ok" }));
            return;
          }
          res.writeHead(404).end("Not Found");
        }
      `),
    },
    gitignore(),
    readme(ctx, "Node.js", ["dev", "build", "start"]),
  ],
};

/** Runtime de un proyecto con framework: Bun si el gestor es bun; Node.js con npm/pnpm (que requieren Node). */
const runtimeOf = (ctx: Context) => (ctx.pm === "bun" ? "bun" : "node");

/** package.json y tsconfig.json de una API TypeScript según el runtime. */
function serverProject(
  ctx: Context,
  deps: { common: Record<string, string>; node?: Record<string, string>; devTypes?: Record<string, string> },
): FileEntry[] {
  const bun = runtimeOf(ctx) === "bun";
  const pkg = {
    name: ctx.packageName,
    private: true,
    version: "0.0.0",
    type: "module",
    ...(bun ? {} : { engines: { node: ">=20" } }),
    scripts: bun
      ? {
          dev: "bun --watch src/index.ts",
          build: "tsc --noEmit && bun build src/index.ts --target=bun --outdir dist",
          start: "bun dist/index.js",
        }
      : // tsc no reescribe los alias @/ de tsconfig: tsc-alias lo hace en dist/ (tsx ya los resuelve en dev).
        { dev: "tsx watch src/index.ts", build: "tsc && tsc-alias", start: "node dist/index.js" },
    dependencies: { ...deps.common, ...(bun ? {} : deps.node) },
    devDependencies: {
      ...deps.devTypes,
      ...(bun ? { "@types/bun": "latest" } : { "@types/node": "^24.0.0", tsx: "^4.0.0", "tsc-alias": "^1.9.0" }),
      typescript: TS,
    },
  };
  const compilerOptions = bun
    ? { target: "ESNext", lib: ["ESNext"], module: "Preserve", moduleResolution: "bundler", types: ["bun"], noEmit: true }
    : { target: "ES2022", module: "NodeNext", moduleResolution: "NodeNext", types: ["node"], outDir: "dist", rootDir: "src" };
  return [
    { path: "package.json", content: json(pkg) },
    {
      path: "tsconfig.json",
      content: json({
        compilerOptions: { ...compilerOptions, paths: { "@/*": ["./src/*"] }, strict: true, skipLibCheck: true },
        include: ["src"],
      }),
    },
  ];
}

export const hono: Framework = {
  id: "hono",
  name: "Hono",
  description: {
    es: "API HTTP con Hono; corre sobre Bun (--pm bun) o Node.js (--pm npm/pnpm, con @hono/node-server)",
    en: "HTTP API with Hono; runs on Bun (--pm bun) or Node.js (--pm npm/pnpm, with @hono/node-server)",
  },
  type: "backend",
  srcDir: "src",
  pathAlias: "@/",
  aliasExtension: (ctx) => (runtimeOf(ctx) === "node" ? ".js" : ""),
  files: (ctx) => [
    ...serverProject(ctx, { common: { hono: "^5.0.0" }, node: { "@hono/node-server": "^2.0.0" } }),
    {
      path: "src/index.ts",
      content:
        runtimeOf(ctx) === "bun"
          ? dedent(`
              import { Hono } from "hono";

              const app = new Hono();

              app.get("/health", (c) => c.json({ status: "ok" }));

              export default { port: Number(process.env.PORT ?? 3000), fetch: app.fetch };
            `)
          : dedent(`
              import { serve } from "@hono/node-server";
              import { Hono } from "hono";

              const app = new Hono();

              app.get("/health", (c) => c.json({ status: "ok" }));

              serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 3000) }, (info) => {
                console.log(\`${t.serverListening} http://localhost:\${info.port}\`);
              });
            `),
    },
    gitignore(),
    readme(ctx, "Hono", ["dev", "build", "start"]),
  ],
};

export const express: Framework = {
  id: "express",
  name: "Express",
  description: {
    es: "API HTTP con Express 5 y TypeScript; corre sobre Bun (--pm bun) o Node.js (--pm npm/pnpm)",
    en: "HTTP API with Express 5 and TypeScript; runs on Bun (--pm bun) or Node.js (--pm npm/pnpm)",
  },
  type: "backend",
  srcDir: "src",
  pathAlias: "@/",
  aliasExtension: (ctx) => (runtimeOf(ctx) === "node" ? ".js" : ""),
  files: (ctx) => [
    ...serverProject(ctx, { common: { express: "^5.0.0" }, devTypes: { "@types/express": "^5.0.0" } }),
    {
      path: "src/index.ts",
      content: dedent(`
        import express from "express";

        const app = express();
        app.use(express.json());

        app.get("/health", (_req, res) => {
          res.json({ status: "ok" });
        });

        const port = Number(process.env.PORT ?? 3000);
        app.listen(port, () => console.log(\`${t.serverListening} http://localhost:\${port}\`));
      `),
    },
    gitignore(),
    readme(ctx, "Express", ["dev", "build", "start"]),
  ],
};

export const nestjs: Framework = {
  id: "nestjs",
  name: "NestJS",
  description: {
    es: "API con NestJS (módulos, inyección de dependencias); corre sobre Bun (--pm bun) o Node.js (--pm npm/pnpm)",
    en: "API with NestJS (modules, dependency injection); runs on Bun (--pm bun) or Node.js (--pm npm/pnpm)",
  },
  type: "backend",
  srcDir: "src",
  // Sin alias: ni `nest build` ni `nest start` reescriben los alias de tsconfig (verificado con Nest 12).
  noAliasReason: {
    es: "ni `nest build` ni `nest start` reescriben los alias de `tsconfig`, y es la convención de los generadores de Nest (`nest g`).",
    en: "neither `nest build` nor `nest start` rewrite `tsconfig` aliases, and it is the convention of Nest's generators (`nest g`).",
  },
  files: (ctx) => [
    {
      path: "package.json",
      content: json({
        name: ctx.packageName,
        private: true,
        version: "0.0.0",
        // Con Bun, Nest compila siempre con tsc (CommonJS) y Bun solo ejecuta: así funcionan las dependencias
        // circulares con forwardRef, que fallan si Bun transpila el TypeScript directamente (INC-009).
        scripts:
          runtimeOf(ctx) === "bun"
            ? { dev: "nest start --watch --exec bun", build: "nest build", start: "bun dist/main.js" }
            : { dev: "nest start --watch", build: "nest build", start: "node dist/main" },
        dependencies: {
          "@nestjs/common": "^12.0.0",
          "@nestjs/core": "^12.0.0",
          "@nestjs/platform-express": "^12.0.0",
          "reflect-metadata": "^0.2.0",
          rxjs: "^7.8.0",
        },
        devDependencies: {
          "@nestjs/cli": "^12.0.0",
          "@types/express": "^5.0.0",
          "@types/node": "^24.0.0",
          typescript: TS,
        },
      }),
    },
    {
      path: "tsconfig.json",
      content: json({
        compilerOptions: {
          target: "ES2022",
          module: "NodeNext",
          moduleResolution: "NodeNext",
          types: ["node"],
          experimentalDecorators: true,
          emitDecoratorMetadata: true,
          outDir: "dist",
          rootDir: "src",
          strict: true,
          strictPropertyInitialization: false,
          skipLibCheck: true,
        },
        include: ["src"],
      }),
    },
    { path: "nest-cli.json", content: json({ sourceRoot: "src", compilerOptions: { deleteOutDir: true } }) },
    {
      path: "src/main.ts",
      content: dedent(`
        import "reflect-metadata";
        import { NestFactory } from "@nestjs/core";
        import { AppModule } from "./app.module";

        async function bootstrap() {
          const app = await NestFactory.create(AppModule);
          await app.listen(Number(process.env.PORT ?? 3000));
        }
        bootstrap();
      `),
    },
    {
      path: "src/app.module.ts",
      content: dedent(`
        import { Module } from "@nestjs/common";
        import { HealthController } from "./health.controller";

        @Module({ controllers: [HealthController] })
        export class AppModule {}
      `),
    },
    {
      path: "src/health.controller.ts",
      content: dedent(`
        import { Controller, Get } from "@nestjs/common";

        @Controller("health")
        export class HealthController {
          @Get()
          check() {
            return { status: "ok" };
          }
        }
      `),
    },
    {
      path: "src/common/types/wrapper-type.ts",
      content: dedent(`
        /**
         * ${t.wrapperTypeDoc.replace(/\n/g, "\n         * ")}
         */
        export type WrapperType<T> = T;
      `),
    },
    { path: "src/common/types/README.md", content: `# src/common/types\n\n${t.wrapperTypeReadme}\n` },
    gitignore(),
    readme(ctx, "NestJS", ["dev", "build", "start"]),
  ],
};

export const backendFrameworks = [bunServe, nodeHttp, hono, express, nestjs];
