import { describe, expect, test } from "bun:test";
import { mkdtemp, readFile, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { builtinArchitectures, builtinFrameworks } from "../src/catalog";
import { buildPlan, resolveLayerPath, validateName, writePlan } from "../src/core/generator";
import { Registry } from "../src/core/registry";
import { renderTree } from "../src/core/tree";
import type { GenerateOptions } from "../src/core/types";
import { setLang } from "../src/i18n";

// Los mensajes comprobados en estos tests están en español.
setLang("es");

const registry = new Registry(builtinFrameworks, builtinArchitectures);

/** Todas las combinaciones válidas framework × arquitectura (y web × api para el monorepo). */
function allCombinations(): GenerateOptions[] {
  const combos: GenerateOptions[] = [];
  for (const fw of registry.frameworks) {
    for (const arch of registry.archsFor(fw.id)) {
      const base = { name: "demo", framework: fw.id, arch: arch.id, pm: "bun" as const };
      if (!fw.composite) {
        combos.push(base);
        continue;
      }
      for (const web of registry.frameworksFor("frontend", { composite: false }))
        for (const webArch of registry.archsFor(web.id))
          for (const api of registry.frameworksFor("backend", { composite: false }))
            for (const apiArch of registry.archsFor(api.id))
              combos.push({
                ...base,
                web: { framework: web.id, arch: webArch.id },
                api: { framework: api.id, arch: apiArch.id },
              });
    }
  }
  return combos;
}

describe("compatibilidad", () => {
  test("cada framework tiene al menos una arquitectura", () => {
    for (const fw of registry.frameworks) expect(registry.archsFor(fw.id).length).toBeGreaterThan(0);
  });

  test("las arquitecturas solo aplican a su tipo de proyecto", () => {
    expect(registry.archsFor("react").map((a) => a.id)).not.toContain("hexagonal");
    expect(registry.archsFor("express").map((a) => a.id)).not.toContain("fsd");
    expect(registry.archsFor("express").map((a) => a.id)).not.toContain("nest-modular");
    expect(registry.archsFor("nestjs").map((a) => a.id)).toContain("nest-modular");
    expect(registry.archsFor("nuxt").map((a) => a.id)).not.toContain("next-clean");
  });

  test("rechaza combinaciones incompatibles", () => {
    expect(() => buildPlan(registry, { name: "x", framework: "react", arch: "hexagonal", pm: "bun" })).toThrow(
      /no es compatible/,
    );
    expect(() => buildPlan(registry, { name: "x", framework: "nope", arch: "fsd", pm: "bun" })).toThrow(/desconocido/);
  });

  test("el monorepo exige web y api del tipo correcto", () => {
    const base = { name: "x", framework: "monorepo", arch: "monorepo-basic", pm: "bun" as const };
    expect(() => buildPlan(registry, base)).toThrow(/web/);
    expect(() =>
      buildPlan(registry, {
        ...base,
        web: { framework: "express", arch: "layered" },
        api: { framework: "hono", arch: "layered" },
      }),
    ).toThrow(/frontend/);
  });
});

describe("plan", () => {
  const combos = allCombinations();

  test(`genera las ${combos.length} combinaciones válidas`, () => {
    expect(combos.length).toBeGreaterThan(50);
    for (const opts of combos) {
      const plan = buildPlan(registry, opts);
      const paths = new Set(plan.files.map((f) => f.path));
      // README en cada capa, sin rutas fuera del proyecto y sin duplicados.
      for (const d of plan.dirs) expect(paths.has(`${d}/README.md`)).toBe(true);
      for (const f of plan.files) expect(f.path.startsWith("/") || f.path.includes("..")).toBe(false);
      expect(paths.size).toBe(plan.files.length);
      expect(paths.has("package.json")).toBe(true);
      expect(paths.has("ARCHITECTURE.md")).toBe(true);
      for (const f of plan.files.filter((f) => f.path.endsWith(".json")))
        expect(() => JSON.parse(f.content)).not.toThrow();
    }
  });

  test("el monorepo monta cada app en apps/ con su nombre de paquete", () => {
    const plan = buildPlan(registry, {
      name: "shop",
      framework: "monorepo",
      arch: "monorepo-basic",
      pm: "pnpm",
      web: { framework: "react", arch: "fsd" },
      api: { framework: "hono", arch: "hexagonal" },
    });
    const file = (p: string) => plan.files.find((f) => f.path === p)?.content ?? "";
    expect(JSON.parse(file("apps/web/package.json")).name).toBe("shop-web");
    expect(JSON.parse(file("apps/api/package.json")).name).toBe("shop-api");
    expect(plan.dirs).toContain("apps/web/src/features");
    expect(plan.dirs).toContain("apps/api/src/application/ports/in");
    expect(file("pnpm-workspace.yaml")).toContain("apps/*");
  });

  test("las rutas ~/ se resuelven desde la raíz y src/ desde srcDir", () => {
    const plan = buildPlan(registry, { name: "n", framework: "nuxt", arch: "nuxt-feature-based", pm: "bun" });
    expect(plan.dirs).toContain("server/api");
    expect(plan.dirs).toContain("app/features/auth/components");
  });

  test("el árbol omite los README de capa", () => {
    const plan = buildPlan(registry, { name: "api", framework: "express", arch: "layered", pm: "npm" });
    const tree = renderTree(plan);
    expect(tree).toStartWith("api/");
    expect(tree).toContain("controllers/");
    expect(tree).not.toContain("controllers/\n│   │   └── README.md");
  });
});

describe("validaciones", () => {
  test("nombres de proyecto", () => {
    expect(validateName("mi-app")).toBeUndefined();
    expect(validateName("Mi App")).toBeDefined();
    expect(validateName("../x")).toBeDefined();
    expect(validateName("")).toBeDefined();
  });

  test("rutas de capa", () => {
    expect(resolveLayerPath("domain/x", "src")).toBe("src/domain/x");
    expect(resolveLayerPath("~/server/api", "app")).toBe("server/api");
    expect(resolveLayerPath("apps", ".")).toBe("apps");
    expect(() => resolveLayerPath("../fuera", "src")).toThrow();
    expect(() => resolveLayerPath("~/../fuera", "src")).toThrow();
    expect(() => resolveLayerPath("~//etc", "src")).toThrow();
  });
});

describe("escritura", () => {
  test("escribe el plan y rechaza directorios no vacíos", async () => {
    const dir = await mkdtemp(join(tmpdir(), "cabinet-"));
    const plan = buildPlan(registry, { name: "app", framework: "hono", arch: "clean", pm: "bun" });
    const target = await writePlan(plan, dir);
    expect(await readFile(join(target, "src/domain/entities/README.md"), "utf8")).toContain("Clean Architecture");
    await expect(writePlan(plan, dir)).rejects.toThrow(/no está vacío/);
  });

  test("acepta un directorio existente vacío", async () => {
    const dir = await mkdtemp(join(tmpdir(), "cabinet-"));
    await mkdir(join(dir, "app"));
    const plan = buildPlan(registry, { name: "app", framework: "vue", arch: "atomic", pm: "bun" });
    await writePlan(plan, dir);
    await writeFile(join(dir, "ok"), "");
  });
});
