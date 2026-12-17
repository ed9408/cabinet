import { describe, expect, test } from "bun:test";
import { builtinArchitectures, builtinFrameworks } from "../src/catalog";
import { buildPlan } from "../src/core/generator";
import { Registry } from "../src/core/registry";
import type { PackageManager } from "../src/core/types";
import { setLang } from "../src/i18n";

setLang("es");
const registry = new Registry(builtinFrameworks, builtinArchitectures);
const project = (framework: string, arch: string, pm: PackageManager = "bun") => {
  const plan = buildPlan(registry, { name: "app", framework, arch, pm });
  const file = (path: string) => plan.files.find((f) => f.path === path)?.content ?? "";
  return { file, tsconfig: () => JSON.parse(file("tsconfig.json")), pkg: () => JSON.parse(file("package.json")) };
};

describe("alias @/", () => {
  test.each(["react", "vue", "svelte"])("%s: tsconfig y vite.config", (fw) => {
    const p = project(fw, "fsd");
    expect(p.tsconfig().compilerOptions.paths).toEqual({ "@/*": ["./src/*"] });
    expect(p.file("vite.config.ts")).toContain('alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) }');
  });

  test.each([
    ["bun", "bun"],
    ["hono", "bun"],
    ["express", "bun"],
    ["hono", "npm"],
    ["express", "pnpm"],
    ["nextjs", "bun"],
  ] as const)("%s (--pm %s): paths en tsconfig", (fw, pm) => {
    const arch = fw === "nextjs" ? "next-clean" : "clean";
    expect(project(fw, arch, pm).tsconfig().compilerOptions.paths).toEqual({ "@/*": ["./src/*"] });
  });

  test("en Node (npm/pnpm), tsc-alias reescribe los alias al compilar; con Bun no hace falta", () => {
    const node = project("express", "clean", "npm").pkg();
    expect(node.scripts.build).toBe("tsc && tsc-alias");
    expect(node.devDependencies).toHaveProperty("tsc-alias");
    const bun = project("express", "clean", "bun").pkg();
    expect(bun.devDependencies).not.toHaveProperty("tsc-alias");
  });

  test.each(["nestjs", "node"])("%s: sin alias, con rutas relativas y el motivo explicado", (fw) => {
    const p = project(fw, fw === "nestjs" ? "nest-modular" : "clean");
    expect(p.tsconfig().compilerOptions.paths).toBeUndefined();
    expect(p.file("ARCHITECTURE.md")).toContain("Este proyecto usa rutas relativas");
  });
});

describe("sección Imports de ARCHITECTURE.md", () => {
  const imports = (fw: string, arch: string, pm: PackageManager = "bun") => {
    const doc = project(fw, arch, pm).file("ARCHITECTURE.md");
    const start = doc.indexOf("## Imports");
    const end = doc.indexOf("\n## ", start + 1); // solo esta sección
    return doc.slice(start, end < 0 ? undefined : end);
  };

  test("usa una capa real de la arquitectura, preferiblemente anidada", () => {
    expect(imports("hono", "hexagonal")).toContain('from "@/domain/model"');
    expect(imports("vue", "fsd")).toContain('from "@/shared/ui"');
    expect(imports("nuxt", "nuxt-feature-based")).toContain("desde `app/`");
  });

  test("en Node muestra la extensión .js obligatoria", () => {
    expect(imports("express", "hexagonal", "npm")).toContain('from "@/domain/model/index.js"');
    expect(imports("express", "hexagonal", "npm")).toContain("NodeNext");
    expect(imports("express", "hexagonal", "bun")).not.toContain(".js");
  });

  test("la raíz de un monorepo no tiene sección Imports (cada app tiene la suya)", () => {
    const plan = buildPlan(registry, {
      name: "m", framework: "monorepo", arch: "monorepo-basic", pm: "bun",
      web: { framework: "react", arch: "fsd" }, api: { framework: "hono", arch: "clean" },
    });
    const doc = (path: string) => plan.files.find((f) => f.path === path)!.content;
    expect(doc("ARCHITECTURE.md")).not.toContain("## Imports");
    expect(doc("apps/web/ARCHITECTURE.md")).toContain('from "@/shared/ui"');
  });
});
