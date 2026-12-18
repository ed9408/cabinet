import { describe, expect, test } from "bun:test";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { builtinArchitectures, builtinFrameworks } from "../src/catalog";
import { buildPlan } from "../src/core/generator";
import { Registry } from "../src/core/registry";
import { buildAddPlan } from "../src/core/add";
import { checkCustomTemplates, toProjectFile } from "../src/core/project-file";
import { createRegistry, exampleFrameworkTemplate, exampleTemplate, validateTemplate } from "../src/core/user-templates";
import { setLang } from "../src/i18n";

// Los mensajes comprobados en estos tests están en español.
setLang("es");

async function dirWith(files: Record<string, unknown>) {
  const dir = await mkdtemp(join(tmpdir(), "cabinet-tpl-"));
  for (const [name, data] of Object.entries(files))
    await writeFile(join(dir, name), typeof data === "string" ? data : JSON.stringify(data));
  return dir;
}

describe("plantillas de usuario", () => {
  test("la plantilla de ejemplo es válida", () => {
    expect(validateTemplate(exampleTemplate("mia"), "x").ok).toBe(true);
  });

  test("rechaza rutas peligrosas, tipos y frameworks desconocidos", () => {
    const bad = (patch: object) => validateTemplate({ ...exampleTemplate("mia"), ...patch }, "x");
    expect(bad({ tree: [{ path: "../etc", description: "x" }] }).ok).toBe(false);
    expect(bad({ tree: [{ path: "/etc", description: "x" }] }).ok).toBe(false);
    expect(bad({ files: [{ path: "~/../x", content: "" }] }).ok).toBe(false);
    expect(bad({ appliesTo: ["mobile"] }).ok).toBe(false);
    expect(bad({ frameworks: ["rails"] }).ok).toBe(false);
  });

  test("se cargan, se usan en el generador y las inválidas se avisan sin romper", async () => {
    const dir = await dirWith({
      "mia.json": exampleTemplate("mia"),
      "rota.json": "{ no es json",
      "clean.json": { ...exampleTemplate("clean"), name: "Clean del equipo" },
      "ignorado.txt": "x",
    });
    const { registry, warnings } = await createRegistry(dir);
    expect(registry.archsFor("hono").map((a) => a.id)).toContain("mia");
    expect(registry.arch("clean").name).toBe("Clean del equipo");
    expect(warnings.some((w) => w.includes("rota.json"))).toBe(true);
    expect(warnings.some((w) => w.includes("sustituye"))).toBe(true);

    const plan = buildPlan(registry, { name: "svc", framework: "express", arch: "mia", pm: "npm" });
    expect(plan.files.find((f) => f.path === "src/core/index.ts")?.content).toContain("// svc");
  });

  test("un directorio inexistente no es un error", async () => {
    const { warnings } = await createRegistry("/no/existe/cabinet");
    expect(warnings).toEqual([]);
  });
});

describe("frameworks personalizados", () => {
  const fw = (patch: object = {}) => ({ ...exampleFrameworkTemplate("equipo"), ...patch });

  test("el framework de ejemplo es válido", () => {
    const result = validateTemplate(fw(), "/x/equipo.json");
    expect(result.ok && result.framework?.id).toBe("equipo");
  });

  test("exige un package.json válido y rutas dentro del proyecto", () => {
    const files = exampleFrameworkTemplate("x").files;
    const bad = (patch: object) => validateTemplate(fw(patch), "x");
    expect(bad({ files: files.filter((f) => f.path !== "package.json") }).ok).toBe(false);
    expect(bad({ files: [{ path: "package.json", content: "{ roto" }] }).ok).toBe(false);
    expect(bad({ files: [...files, { path: "../fuera.ts", content: "" }] }).ok).toBe(false);
    expect(bad({ files: [...files, { path: "~/x.ts", content: "" }] }).ok).toBe(false);
    expect(bad({ srcDir: "../src" }).ok).toBe(false);
    expect(bad({ pathAlias: "@" }).ok).toBe(false);
    expect(bad({ type: "mobile" }).ok).toBe(false);
    expect(bad({ srcDir: "." }).ok).toBe(true);
  });

  test("se usa en el generador con las arquitecturas de su tipo, y una arquitectura puede limitarse a él", async () => {
    const dir = await dirWith({
      "equipo.json": fw(),
      "solo-equipo.json": { ...exampleTemplate("solo-equipo"), frameworks: ["equipo"] },
    });
    const { registry, warnings } = await createRegistry(dir);
    expect(warnings).toEqual([]);
    expect(registry.archsFor("equipo").map((a) => a.id)).toEqual(expect.arrayContaining(["clean", "hexagonal", "solo-equipo"]));
    expect(registry.archsFor("equipo").map((a) => a.id)).not.toContain("fsd");

    const opts = { name: "svc", framework: "equipo", arch: "clean", pm: "bun" as const, tests: true, lint: "biome" as const };
    const plan = buildPlan(registry, opts);
    const file = (p: string) => plan.files.find((f) => f.path === p)?.content;
    expect(JSON.parse(file("package.json")!)).toMatchObject({ name: "svc", scripts: { "check:architecture": expect.any(String), test: "vitest run", lint: "biome check" } });
    expect(file("src/main.ts")).toBe('console.log("svc");\n');
    expect(file("README.md")).toContain("# svc"); // generado: la plantilla no trae README
    expect(file("src/domain/entities/README.md")).toBeDefined();

    // cabinet.json lo registra: sin la plantilla instalada, --from y cabinet add lo explican.
    const project = toProjectFile(registry, opts);
    expect(project.customTemplates).toEqual(["equipo"]);
    expect(() => checkCustomTemplates(new Registry(builtinFrameworks, builtinArchitectures), project)).toThrow("equipo");
  });

  test("una arquitectura limitada a un framework desconocido sigue siendo inválida", async () => {
    const { warnings } = await createRegistry(await dirWith({ "a.json": { ...exampleTemplate("a"), frameworks: ["no-existe"] } }));
    expect(warnings.join("\n")).toContain("no-existe");
  });

  test("un framework con el id de uno interno lo sustituye con aviso", async () => {
    const { registry, warnings } = await createRegistry(await dirWith({ "hono.json": exampleFrameworkTemplate("hono") }));
    expect(registry.framework("hono").source).toContain("hono.json");
    expect(warnings.join("\n")).toContain("sustituye");
  });

  test("cabinet add: un elemento sin archivos para el framework da un error claro", async () => {
    const { registry } = await createRegistry(await dirWith({ "web.json": { ...exampleFrameworkTemplate("web"), type: "frontend" } }));
    const arch = registry.arch("atomic");
    expect(() =>
      buildAddPlan({ target: { prefix: "", fw: registry.framework("web"), arch }, element: arch.elements![0]! }, "base-button", { name: "x" }, "/x"),
    ).toThrow("no tiene archivos");
  });
});

describe("elementos en plantillas de usuario", () => {
  test("sin path (repartidos por capas) y con archivos por framework", () => {
    const result = validateTemplate(
      {
        ...exampleTemplate("capas"),
        elements: [
          { id: "resource", description: "x", files: [{ path: "core/{{name}}.ts", content: "export {};\n" }] },
          { id: "widget", description: "x", path: "ui/{{Name}}", readme: false, multiWord: ["vue"], files: [{ path: "{{Name}}.tsx", content: "x", frameworks: ["react"] }] },
        ],
      },
      "x",
    );
    expect(result.ok).toBe(true);
    expect(result.ok && result.arch?.elements?.[1]).toMatchObject({ readme: false, multiWord: ["vue"], files: [{ frameworks: ["react"] }] });
  });

  test("sin path, cada archivo debe llevar {{name}}", () => {
    const result = validateTemplate({ ...exampleTemplate("capas"), elements: [{ id: "r", description: "x", files: [{ path: "core/fijo.ts", content: "" }] }] }, "x");
    expect(result.ok).toBe(false);
  });
});
