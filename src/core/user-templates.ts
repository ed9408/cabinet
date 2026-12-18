import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { builtinArchitectures, builtinFrameworks } from "../catalog";
import { lang, t } from "../i18n";
import { cabinetHome } from "./config";
import { invalidRulePatterns } from "./dependency-rules";
import { Registry } from "./registry";
import { subdirs, templateFilesIn } from "./template-repos";
import { PROJECT_TYPES, type Architecture } from "./types";

export const templatesDir = () => process.env.CABINET_TEMPLATES_DIR ?? join(cabinetHome(), "templates");

// Los esquemas se construyen al validar para que los mensajes salgan en el idioma activo.
function architectureSchema() {
  z.config(lang === "es" ? z.locales.es() : z.locales.en());
  const text = z.union([z.string().min(1), z.object({ es: z.string().min(1), en: z.string().min(1) })]);
  const safePath = z
    .string()
    .min(1)
    .refine((p) => !p.replace(/^~\//, "").startsWith("/") && !p.split(/[\\/]/).includes(".."), {
      message: t.tplPathRule,
    });
  return z.object({
    id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/, t.tplIdRule),
    name: text,
    description: text,
    appliesTo: z.array(z.enum(PROJECT_TYPES)).min(1),
    frameworks: z.array(z.string()).min(1).optional(),
    tree: z.array(z.object({ path: safePath, description: text })).min(1),
    files: z.array(z.object({ path: safePath, content: z.string() })).optional(),
    elements: z
      .array(
        z.object({
          id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/, t.tplIdRule),
          description: text,
          path: safePath.refine((p) => p.includes("{{name}}"), { message: t.tplElementPathRule }),
          segments: z.number().int().min(1).max(3).optional(),
          dirs: z.array(z.object({ path: safePath, description: text })).optional(),
          files: z.array(z.object({ path: safePath, content: text.or(z.literal("")) })).optional(),
          nestModule: z.boolean().optional(),
        }),
      )
      .optional(),
    rules: z
      .array(
        z.object({
          name: z.string().regex(/^[a-z0-9][a-z0-9-]*$/, t.tplIdRule),
          description: text,
          from: z.string().min(1),
          to: z.string().min(1),
          toNot: z.string().min(1).optional(),
          severity: z.enum(["error", "warn"]).optional(),
        }),
      )
      .optional(),
  });
}

export type ValidationResult = { ok: true; arch: Architecture } | { ok: false; errors: string[] };

export function validateTemplate(data: unknown, source: string): ValidationResult {
  const result = architectureSchema().safeParse(data);
  if (!result.success)
    return {
      ok: false,
      errors: result.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`),
    };
  const unknown = (result.data.frameworks ?? []).filter((f) => !builtinFrameworks.some((b) => b.id === f));
  if (unknown.length) return { ok: false, errors: [t.tplUnknownFrameworks(unknown)] };
  const badRegex = (result.data.rules ?? []).flatMap((r) => invalidRulePatterns(r).map((p) => `rules.${r.name}: ${p}`));
  if (badRegex.length) return { ok: false, errors: badRegex.map(t.tplInvalidRegex) };
  return { ok: true, arch: { ...result.data, source } };
}

export async function validateTemplateFile(path: string): Promise<ValidationResult> {
  let data: unknown;
  try {
    data = JSON.parse(await readFile(path, "utf8"));
  } catch (e) {
    return { ok: false, errors: [t.tplJsonError((e as Error).message)] };
  }
  return validateTemplate(data, path);
}

/**
 * Carga las plantillas de usuario: los JSON de la carpeta de plantillas y los de cada subcarpeta
 * (repositorios añadidos con `cabinet templates add`). Las inválidas se omiten y se informan en `warnings`.
 */
export async function loadUserTemplates(dir = templatesDir()) {
  const architectures: Architecture[] = [];
  const warnings: string[] = [];
  let entries: string[];
  try {
    entries = (await readdir(dir)).filter((f) => f.endsWith(".json")).sort();
  } catch {
    return { architectures, warnings };
  }
  const files = [...entries.map((f) => join(dir, f)), ...subdirs(dir).flatMap((d) => templateFilesIn(join(dir, d)))];
  for (const path of files) {
    const result = await validateTemplateFile(path);
    if (result.ok) architectures.push(result.arch);
    else warnings.push(t.tplSkipped(path, result.errors));
  }
  return { architectures, warnings };
}

/** Registro con el catálogo interno + plantillas del usuario (estas sobrescriben por id). */
export async function createRegistry(dir?: string) {
  const user = await loadUserTemplates(dir);
  const seen = new Map<string, string>();
  for (const a of user.architectures) {
    if (builtinArchitectures.some((b) => b.id === a.id)) user.warnings.push(t.tplOverrides(a.id, a.source ?? ""));
    const previous = seen.get(a.id);
    if (previous) user.warnings.push(t.tplDuplicate(a.id, previous, a.source ?? ""));
    seen.set(a.id, a.source ?? "");
  }
  return {
    registry: new Registry(builtinFrameworks, [...builtinArchitectures, ...user.architectures]),
    warnings: user.warnings,
  };
}

export const exampleTemplate = (id: string) => ({
  id,
  name: t.tplExampleName,
  description: t.tplExampleDescription,
  appliesTo: ["backend"],
  tree: [
    { path: "core", description: t.tplExampleCore },
    { path: "adapters", description: t.tplExampleAdapters },
  ],
  files: [{ path: "core/index.ts", content: "// {{projectName}}\nexport {};\n" }],
});
