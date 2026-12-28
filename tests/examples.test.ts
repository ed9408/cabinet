import { describe, expect, test } from "bun:test";
import { builtinArchitectures, builtinFrameworks } from "../src/catalog";
import { exampleFiles, rewriteImports } from "../src/core/examples";
import { buildPlan } from "../src/core/generator";
import { Registry } from "../src/core/registry";
import type { Context, GenerateOptions } from "../src/core/types";
import { setLang } from "../src/i18n";

setLang("es");
const registry = new Registry(builtinFrameworks, builtinArchitectures);
const ctx = (pm: Context["pm"] = "bun"): Context => ({ projectName: "x", packageName: "x", pm });
const fw = (id: string) => registry.framework(id);

describe("adaptación de imports", () => {
  const imp = 'import { a } from "@/domain/model/user";';
  test.each([
    ["hono", "bun", "src/config/container.ts", 'from "@/domain/model/user"'],
    ["express", "npm", "src/config/container.ts", 'from "@/domain/model/user.js"'],
    ["nestjs", "bun", "src/config/container.ts", 'from "../domain/model/user"'],
    ["node", "bun", "src/adapters/in/http/users.http.ts", 'from "../../../domain/model/user.ts"'],
    ["node", "bun", "src/index.ts", 'from "./domain/model/user.ts"'],
  ] as const)("%s (--pm %s) en %s", (id, pm, file, expected) => {
    expect(rewriteImports(imp, file, fw(id), ctx(pm))).toContain(expected);
  });

  test("solo toca los imports @/ (no los paquetes ni los relativos)", () => {
    const src = 'import x from "express";\nimport { y } from "./y";\nexport { z } from "@/z";';
    expect(rewriteImports(src, "src/a.ts", fw("express"), ctx("npm"))).toBe(
      'import x from "express";\nimport { y } from "./y";\nexport { z } from "@/z.js";',
    );
  });
});

describe("catálogo de ejemplos", () => {
  const withExamples = builtinArchitectures.filter((a) => a.examples);

  test("todas las arquitecturas que no son de monorepo tienen ejemplo", () => {
    const missing = builtinArchitectures.filter((a) => !a.examples && !a.id.startsWith("monorepo")).map((a) => a.id);
    expect(missing).toEqual([]);
  });

  test("cada import @/ de un ejemplo apunta a un archivo del propio ejemplo", () => {
    for (const arch of withExamples) {
      const frameworks = registry.frameworks.filter((f) => registry.isCompatible(arch, f) && !f.composite);
      for (const f of frameworks) {
        const files = exampleFiles(arch, f, ctx());
        const known = new Set(files.map((x) => x.path.replace(/\.(ts|tsx)$/, "")));
        for (const file of files)
          for (const [, target] of file.content.matchAll(/from\s+["']@\/([^"']+)["']/g))
            expect(known.has(target!) || known.has(`${target}/index`), `${arch.id}/${f.id}: ${file.path} → @/${target}`).toBe(true);
      }
    }
  });

  test("solo sintaxis que Node ejecuta sin compilar (salvo nest-modular, que es solo NestJS)", () => {
    for (const arch of withExamples.filter((a) => a.id !== "nest-modular"))
      for (const file of arch.examples!.files) {
        expect(file.content, `${arch.id}: ${file.path}`).not.toMatch(/\benum\s+\w+/);
        expect(file.content, `${arch.id}: ${file.path}`).not.toMatch(/constructor\([^)]*\b(private|public|protected|readonly)\s/);
      }
  });
});

describe("proyectos generados con ejemplos", () => {
  const plan = (opts: Partial<GenerateOptions>) =>
    buildPlan(registry, { name: "app", framework: "hono", arch: "hexagonal", pm: "bun", examples: true, ...opts });
  const file = (p: ReturnType<typeof plan>, path: string) => p.files.find((f) => f.path === path)?.content;

  test("backend: adaptador HTTP montado en el punto de entrada", () => {
    const p = plan({});
    expect(file(p, "src/adapters/in/http/users.http.ts")).toContain('from "@/config/container"');
    expect(file(p, "src/index.ts")).toContain('app.route("/users", usersHttp)');
    expect(file(p, "ARCHITECTURE.md")).toContain("## Código de ejemplo");
    expect(file(p, "ARCHITECTURE.md")).toContain("curl -X POST http://localhost:3000/users");
    expect(JSON.parse(file(p, "cabinet.json")!).examples).toBe(true);
  });

  test("nest-modular usa su propio módulo, sin adaptador genérico", () => {
    const p = plan({ framework: "nestjs", arch: "nest-modular" });
    expect(file(p, "src/app.module.ts")).toContain("imports: [UsersModule]");
    expect(file(p, "src/app.module.ts")).toContain('from "./modules/users/users.module"');
    expect(p.files.some((f) => f.content.includes("UsersHttpModule"))).toBe(false);
  });

  test("frontend: lógica y estado, sin servidor", () => {
    const p = plan({ framework: "react", arch: "fsd" });
    expect(file(p, "src/features/auth/model/session.ts")).toContain("createStore");
    expect(file(p, "ARCHITECTURE.md")).toContain("useSyncExternalStore");
    expect(file(p, "ARCHITECTURE.md")).not.toContain("curl");
  });

  test("Next y Nuxt: API en /api/users", () => {
    expect(file(plan({ framework: "nextjs", arch: "next-clean" }), "src/app/api/users/[id]/route.ts")).toContain("export async function GET");
    expect(file(plan({ framework: "nuxt", arch: "nuxt-feature-based" }), "server/api/users/index.post.ts")).toContain("defineEventHandler");
  });

  test("sin ejemplos, el proyecto no cambia", () => {
    const p = plan({ examples: false });
    expect(file(p, "src/adapters/in/http/users.http.ts")).toBeUndefined();
    expect(file(p, "src/index.ts")).not.toContain("usersHttp");
    expect(file(p, "ARCHITECTURE.md")).not.toContain("## Código de ejemplo");
  });
});

describe("URL de la API en los ejemplos de frontend", () => {
  const httpOf = (framework: string) =>
    buildPlan(new Registry(builtinFrameworks, builtinArchitectures), { name: "web", framework, arch: "fsd", pm: "bun", examples: true })
      .files.find((f) => f.path.endsWith("shared/api/http.ts"))!.content;

  test("con Vite se lee de VITE_API_URL; sin Vite (Angular) queda fija", () => {
    expect(httpOf("react")).toContain("import.meta.env.VITE_API_URL");
    expect(httpOf("angular")).not.toContain("import.meta.env");
    expect(httpOf("angular")).toContain('const API_URL = "/api";');
  });
});
