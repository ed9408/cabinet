import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { builtinArchitectures, builtinFrameworks } from "../catalog";
import { lang, t, tr } from "../i18n";
import { cabinetHome } from "./config";
import { invalidRulePatterns } from "./dependency-rules";
import { Registry } from "./registry";
import { subdirs, templateFilesIn } from "./template-repos";
import { readme } from "../catalog/frameworks/shared";
import { json, render } from "./render";
import { PROJECT_TYPES, type Architecture, type Framework } from "./types";

export const templatesDir = () => process.env.CABINET_TEMPLATES_DIR ?? join(cabinetHome(), "templates");

// Los esquemas se construyen al validar para que los mensajes salgan en el idioma activo.
function schemas() {
  z.config(lang === "es" ? z.locales.es() : z.locales.en());
  const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, t.tplIdRule);
  const text = z.union([z.string().min(1), z.object({ es: z.string().min(1), en: z.string().min(1) })]);
  const noEscape = (p: string) => !p.replace(/^~\//, "").startsWith("/") && !p.split(/[\\/]/).includes("..");
  const safePath = z.string().min(1).refine(noEscape, { message: t.tplPathRule });
  // Archivos de un framework: relativos a la raíz del proyecto (sin "~/").
  const rootPath = safePath.refine((p) => !p.startsWith("~/"), { message: t.tplPathRule });
  const hasName = (p: string) => /\{\{\s*(name|Name|nameCamel)\s*\}\}/.test(p);

  const element = z
    .object({
      id,
      description: text,
      path: safePath.refine(hasName, { message: t.tplElementPathRule }).optional(),
      readme: z.boolean().optional(),
      segments: z.number().int().min(1).max(3).optional(),
      multiWord: z.array(z.string()).optional(),
      dirs: z.array(z.object({ path: safePath, description: text })).optional(),
      files: z
        .array(z.object({ path: safePath, content: text.or(z.literal("")), frameworks: z.array(z.string()).min(1).optional() }))
        .optional(),
      nestModule: z.boolean().optional(),
    })
    // Sin carpeta propia, los archivos se reparten por las capas: cada uno debe llevar el nombre.
    .refine((e) => e.path || (e.files?.length && e.files.every((f) => hasName(f.path))), {
      message: t.tplElementPathRule,
      path: ["path"],
    });

  const architecture = z.object({
    kind: z.literal("architecture").optional(),
    id,
    name: text,
    description: text,
    appliesTo: z.array(z.enum(PROJECT_TYPES)).min(1),
    frameworks: z.array(z.string()).min(1).optional(),
    tree: z.array(z.object({ path: safePath, description: text })).min(1),
    files: z.array(z.object({ path: safePath, content: z.string() })).optional(),
    elements: z.array(element).optional(),
    rules: z
      .array(
        z.object({
          name: id,
          description: text,
          from: z.string().min(1),
          to: z.string().min(1),
          toNot: z.string().min(1).optional(),
          severity: z.enum(["error", "warn"]).optional(),
        }),
      )
      .optional(),
  });

  const framework = z.object({
    kind: z.literal("framework"),
    id,
    name: text,
    description: text,
    type: z.enum(PROJECT_TYPES),
    srcDir: z
      .string()
      .min(1)
      .refine((p) => p === "." || (noEscape(p) && !p.startsWith("~/")), { message: t.tplPathRule })
      .optional(),
    pathAlias: z.string().regex(/^[@#~$][\w-]*\/$/, t.tplAliasRule).optional(),
    files: z
      .array(z.object({ path: rootPath, content: z.string() }))
      .min(1)
      .refine((files) => validPackageJson(files.find((f) => f.path === "package.json")?.content), {
        message: t.tplPackageJsonRule,
      }),
  });

  return { architecture, framework };
}

/** El package.json de un framework debe existir y ser JSON válido una vez sustituidas las variables. */
function validPackageJson(content: string | undefined): boolean {
  if (content === undefined) return false;
  try {
    JSON.parse(render(content, { projectName: "x", packageName: "x", pm: "npm" }));
    return true;
  } catch {
    return false;
  }
}

/** Un framework personalizado a partir de su JSON (ya validado). */
function toFramework(data: z.infer<ReturnType<typeof schemas>["framework"]>, source: string): Framework {
  return {
    id: data.id,
    name: data.name,
    description: data.description,
    type: data.type,
    srcDir: data.srcDir ?? "src",
    ...(data.pathAlias && { pathAlias: data.pathAlias }),
    source,
    files: (ctx) => {
      const vars = { projectName: ctx.projectName, packageName: ctx.packageName, pm: ctx.pm };
      const files = data.files.map((f) => ({ path: f.path, content: render(f.content, vars) }));
      // El README de la app recibe secciones (extras); si la plantilla no trae uno, se genera.
      return files.some((f) => f.path === "README.md") ? files : [...files, readme(ctx, tr(data.name))];
    },
  };
}

export type ValidationResult =
  | { ok: true; arch: Architecture; framework?: undefined }
  | { ok: true; framework: Framework; arch?: undefined }
  | { ok: false; errors: string[] };

const issues = (error: z.ZodError) => error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`);

/**
 * Valida una plantilla: una arquitectura o, con `"kind": "framework"`, un framework. `frameworks` son los
 * ids conocidos a los que una arquitectura puede limitarse (los internos y los personalizados).
 */
export function validateTemplate(
  data: unknown,
  source: string,
  frameworks: string[] = builtinFrameworks.map((f) => f.id),
): ValidationResult {
  const { architecture, framework } = schemas();
  if ((data as { kind?: unknown } | null)?.kind === "framework") {
    const result = framework.safeParse(data);
    return result.success ? { ok: true, framework: toFramework(result.data, source) } : { ok: false, errors: issues(result.error) };
  }
  const result = architecture.safeParse(data);
  if (!result.success) return { ok: false, errors: issues(result.error) };
  const { kind: _, ...arch } = result.data;
  const unknown = (arch.frameworks ?? []).filter((f) => !frameworks.includes(f));
  if (unknown.length) return { ok: false, errors: [t.tplUnknownFrameworks(unknown)] };
  const badRegex = (arch.rules ?? []).flatMap((r) => invalidRulePatterns(r).map((p) => `rules.${r.name}: ${p}`));
  if (badRegex.length) return { ok: false, errors: badRegex.map(t.tplInvalidRegex) };
  return { ok: true, arch: { ...arch, source } };
}

async function readTemplate(path: string): Promise<{ data?: unknown; error?: string }> {
  try {
    return { data: JSON.parse(await readFile(path, "utf8")) };
  } catch (e) {
    return { error: t.tplJsonError((e as Error).message) };
  }
}

export async function validateTemplateFile(path: string, frameworks?: string[]): Promise<ValidationResult> {
  const { data, error } = await readTemplate(path);
  return error ? { ok: false, errors: [error] } : validateTemplate(data, path, frameworks);
}

/**
 * Carga las plantillas de usuario: los JSON de la carpeta de plantillas y los de cada subcarpeta
 * (repositorios añadidos con `cabinet templates add`). Primero los frameworks, para que las arquitecturas
 * puedan limitarse a ellos. Las inválidas se omiten y se informan en `warnings`.
 */
export async function loadUserTemplates(dir = templatesDir()) {
  const architectures: Architecture[] = [];
  const frameworks: Framework[] = [];
  const warnings: string[] = [];
  let entries: string[];
  try {
    entries = (await readdir(dir)).filter((f) => f.endsWith(".json")).sort();
  } catch {
    return { architectures, frameworks, warnings };
  }
  const paths = [...entries.map((f) => join(dir, f)), ...subdirs(dir).flatMap((d) => templateFilesIn(join(dir, d)))];
  const read = await Promise.all(paths.map(async (path) => ({ path, ...(await readTemplate(path)) })));
  const isFramework = (data: unknown) => (data as { kind?: unknown } | null)?.kind === "framework";

  for (const { path, data, error } of read.filter((r) => r.error || isFramework(r.data))) {
    const result: ValidationResult = error ? { ok: false, errors: [error] } : validateTemplate(data, path);
    if (result.ok && result.framework) frameworks.push(result.framework);
    else if (!result.ok) warnings.push(t.tplSkipped(path, result.errors));
  }
  const known = [...builtinFrameworks, ...frameworks].map((f) => f.id);
  for (const { path, data } of read.filter((r) => !r.error && !isFramework(r.data))) {
    const result = validateTemplate(data, path, known);
    if (result.ok && result.arch) architectures.push(result.arch);
    else if (!result.ok) warnings.push(t.tplSkipped(path, result.errors));
  }
  return { architectures, frameworks, warnings };
}

/** Registro con el catálogo interno + plantillas del usuario (estas sobrescriben por id). */
export async function createRegistry(dir?: string) {
  const user = await loadUserTemplates(dir);
  const check = (items: { id: string; source?: string }[], builtin: { id: string }[]) => {
    const seen = new Map<string, string>();
    for (const a of items) {
      if (builtin.some((b) => b.id === a.id)) user.warnings.push(t.tplOverrides(a.id, a.source ?? ""));
      const previous = seen.get(a.id);
      if (previous) user.warnings.push(t.tplDuplicate(a.id, previous, a.source ?? ""));
      seen.set(a.id, a.source ?? "");
    }
  };
  check(user.frameworks, builtinFrameworks);
  check(user.architectures, builtinArchitectures);
  return {
    registry: new Registry([...builtinFrameworks, ...user.frameworks], [...builtinArchitectures, ...user.architectures]),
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

/** Framework personalizado de ejemplo (`cabinet templates init <id> --kind framework`): backend con tsx. */
export const exampleFrameworkTemplate = (id: string) => ({
  kind: "framework",
  id,
  name: t.tplExampleFrameworkName,
  description: t.tplExampleFrameworkDescription,
  type: "backend",
  srcDir: "src",
  pathAlias: "@/",
  files: [
    {
      path: "package.json",
      content: json({
        name: "{{packageName}}",
        private: true,
        version: "0.0.0",
        type: "module",
        scripts: { dev: "tsx watch src/main.ts", start: "tsx src/main.ts", build: "tsc --noEmit" },
        devDependencies: { tsx: "^4.0.0", typescript: "^6.0.0", "@types/node": "^24.0.0" },
      }),
    },
    {
      path: "tsconfig.json",
      content: json({
        compilerOptions: {
          target: "ES2022",
          module: "ESNext",
          moduleResolution: "bundler",
          strict: true,
          skipLibCheck: true,
          noEmit: true,
          types: ["node"],
          paths: { "@/*": ["./src/*"] },
        },
        include: ["src"],
      }),
    },
    { path: "src/main.ts", content: 'console.log("{{projectName}}");\n' },
    { path: ".gitignore", content: "node_modules\ndist\n" },
  ],
});
