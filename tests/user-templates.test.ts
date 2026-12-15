import { describe, expect, test } from "bun:test";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildPlan } from "../src/core/generator";
import { createRegistry, exampleTemplate, validateTemplate } from "../src/core/user-templates";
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
