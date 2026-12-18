import { mkdir, readdir, writeFile } from "node:fs/promises";
import { dirname, join, posix } from "node:path";
import { t, tr } from "../i18n";
import {
  RULES_CONFIG,
  rulesConfig,
  rulesDocSection,
  scanDirs,
  withRulesScript,
  workspaceRulesCommand,
  workspaceRun,
} from "./dependency-rules";
import { exampleContext, exampleFiles, examplesDocSection, rewriteImports } from "./examples";
import { applyToPackageJson, linterAddition, testRunner, testsAddition, type Addition, type Linter } from "./extras";
import type { Registry } from "./registry";
import { PROJECT_FILE, toProjectFile } from "./project-file";
import { json, render } from "./render";
import {
  CabinetError,
  type AppSelection,
  type Architecture,
  type Context,
  type Framework,
  type GenerateOptions,
  type Plan,
} from "./types";

const NAME_RE = /^[a-z0-9][a-z0-9._-]*$/;

/** Devuelve un mensaje de error o `undefined` si el nombre es válido. */
export function validateName(name: string): string | undefined {
  if (!name) return t.nameRequired;
  if (name.length > 214) return t.nameTooLong;
  if (!NAME_RE.test(name)) return t.nameFormat;
}

/** Resuelve la ruta de una capa respecto a `srcDir` (o a la raíz si empieza por `~/`) y evita salir del proyecto. */
export function resolveLayerPath(path: string, srcDir: string): string {
  const rel = path.startsWith("~/") ? path.slice(2) : path;
  const normalized = posix.normalize(path.startsWith("~/") ? rel : posix.join(srcDir, rel)).replace(/\/+$/, "");
  if (
    !rel ||
    posix.isAbsolute(rel) ||
    rel.split(/[\\/]/).includes("..") ||
    normalized === "." ||
    normalized.startsWith("..")
  )
    throw new CabinetError(t.invalidPath(path));
  return normalized;
}

function layerReadme(dir: string, description: string, arch: Architecture): string {
  return `# ${dir}\n\n${description}\n\n${t.layerNote(tr(arch.name))}\n`;
}

function architectureDoc(arch: Architecture, fw: Framework, layers: [string, string][], ctx: Context): string {
  const rows = layers.map(([p, d]) => `| \`${p}/\` | ${d.replace(/\|/g, "\\|").replace(/\n/g, " ")} |`);
  return [
    `# ${t.archDocTitle(tr(arch.name))}`,
    "",
    tr(arch.description),
    "",
    `- **Framework:** ${tr(fw.name)}`,
    `- **${t.archDocGeneratedWith}:** [cabinet](https://www.npmjs.com/package/cabinet-cli)`,
    "",
    `## ${t.archDocStructure}`,
    "",
    `| ${t.archDocFolder} | ${t.archDocResponsibility} |`,
    "| --- | --- |",
    ...rows,
    "",
    ...importsSection(fw, layers, ctx),
  ].join("\n");
}

/** Sección "Añadir elementos": qué se puede añadir después con `cabinet add`. */
function addDocSection(arch: Architecture): string[] {
  const rows = (arch.elements ?? []).map((e) => {
    const name = e.segments && e.segments > 1 ? t.archDocAddNameNested : t.archDocAddName;
    return `| \`cabinet add ${e.id} ${name}\` | ${tr(e.description).replace(/\|/g, "\\|")} |`;
  });
  return [`## ${t.archDocAddTitle}`, "", t.archDocAdd, "", `| ${t.archDocAddCommand} | ${t.archDocAddWhat} |`, "| --- | --- |", ...rows, ""];
}

/** Cómo importar entre capas: con el alias del framework o, si no lo hay, con rutas relativas. */
function importsSection(fw: Framework, layers: [string, string][], ctx: Context): string[] {
  let body: string;
  if (fw.pathAlias) {
    // Ejemplo real: una capa de srcDir, mejor anidada ("src/shared/ui" → "@/shared/ui").
    const inner = layers.map(([p]) => p.slice(fw.srcDir.length + 1)).filter((_, i) => layers[i]![0].startsWith(`${fw.srcDir}/`));
    const ext = fw.aliasExtension?.(ctx) ?? "";
    const layer = inner.find((p) => p.includes("/")) ?? inner[0] ?? "…";
    // Con extensión obligatoria se importa un archivo, no una carpeta: "@/domain/model/index.js".
    const example = `${fw.pathAlias}${layer}${ext ? `/index${ext}` : ""}`;
    body = t.archDocAlias(fw.pathAlias, fw.srcDir, example) + (ext ? `\n\n${t.archDocAliasExtension(ext)}` : "");
  } else if (fw.noAliasReason) {
    body = t.archDocNoAlias(tr(fw.noAliasReason));
  } else {
    return []; // p. ej. la raíz de un monorepo: cada app documenta sus propios imports
  }
  return [`## ${t.archDocImports}`, "", body, ""];
}

/** Opciones que añaden piezas al proyecto (comunes a todas las apps de un monorepo). */
interface Features {
  rules: boolean;
  examples: boolean;
  lint: Linter;
  tests: boolean;
}

function appPlan(registry: Registry, sel: AppSelection, baseCtx: Context, features: Features): Omit<Plan, "name"> {
  const { rules, examples } = features;
  const fw = registry.framework(sel.framework);
  const arch = registry.arch(sel.arch, fw.id);
  const withExamples = examples && !!arch.examples;
  // Con ejemplos, los backends montan las rutas de ejemplo en su punto de entrada.
  const ctx: Context = withExamples ? { ...baseCtx, example: exampleContext(arch, fw) } : baseCtx;
  const files = new Map<string, string>();
  for (const f of fw.files(ctx)) files.set(f.path, f.content);

  const layers: [string, string][] = arch.tree.map((n) => [
    resolveLayerPath(n.path, fw.srcDir),
    tr(n.description),
  ]);
  for (const [dir, description] of layers)
    files.set(`${dir}/README.md`, layerReadme(dir, description, arch));
  for (const f of arch.files ?? [])
    files.set(resolveLayerPath(f.path, fw.srcDir), render(f.content, { projectName: ctx.projectName, packageName: ctx.packageName, pm: ctx.pm }));
  let doc = architectureDoc(arch, fw, layers, ctx);
  if (arch.elements?.length) doc = `${doc.trimEnd()}\n\n${addDocSection(arch).join("\n")}`;

  if (withExamples) {
    for (const f of exampleFiles(arch, fw, ctx)) files.set(resolveLayerPath(f.path, fw.srcDir), f.content);
    // Los imports "@/…" del ejemplo (y del punto de entrada) se adaptan al framework.
    for (const [path, content] of files)
      if (/\.(ts|tsx|vue|svelte)$/.test(path)) files.set(path, rewriteImports(content, path, fw, ctx));
    doc = `${doc.trimEnd()}\n\n${examplesDocSection(arch).join("\n")}`;
  }

  if (rules) {
    // Reglas de dependencias: .dependency-cruiser.json + script check:architecture (+ sección en la doc).
    const dirs = scanDirs(fw.srcDir, layers.map(([p]) => p));
    files.set(RULES_CONFIG, json(rulesConfig(arch.rules ?? [], fw.srcDir, files.has("tsconfig.json"))));
    const command = fw.composite
      ? workspaceRulesCommand(ctx, dirs)
      : `depcruise ${dirs.join(" ")} --config ${RULES_CONFIG}`;
    files.set("package.json", withRulesScript(files.get("package.json")!, command));
    doc = `${doc.trimEnd()}\n\n${rulesDocSection(arch, ctx).join("\n")}`;
  }

  // Extras: linter/formateador y tests. En la raíz de un monorepo solo se añaden los scripts que
  // los ejecutan en cada app (cada app trae su configuración).
  const additions: Addition[] = [];
  if (fw.composite) {
    const each = (script: string) => workspaceRun(ctx, script);
    if (features.lint !== "none")
      additions.push({ files: [], scripts: { lint: each("lint"), format: each("format") }, devDependencies: {} });
    if (features.tests) additions.push({ files: [], scripts: { test: each("test") }, devDependencies: {} });
  } else {
    const lint = linterAddition(features.lint, fw);
    if (lint) additions.push(lint);
    if (features.tests) additions.push(testsAddition(fw, arch, ctx, withExamples));
  }
  for (const add of additions) {
    for (const f of add.files) files.set(f.path, f.content);
    files.set("package.json", applyToPackageJson(files.get("package.json")!, add));
  }
  if (additions.length) files.set("README.md", `${files.get("README.md")!.trimEnd()}\n\n${extrasReadme(fw, ctx, features)}`);
  files.set("ARCHITECTURE.md", doc);

  return {
    dirs: [...new Set(layers.map(([d]) => d))],
    files: [...files].map(([path, content]) => ({ path, content })),
  };
}

const prefixed = (prefix: string, p: Omit<Plan, "name">): Omit<Plan, "name"> => ({
  dirs: p.dirs.map((d) => `${prefix}/${d}`),
  files: p.files.map((f) => ({ ...f, path: `${prefix}/${f.path}` })),
});

/** Construye en memoria todo lo que se va a generar; valida compatibilidades. */
export function buildPlan(registry: Registry, opts: GenerateOptions): Plan {
  const nameError = validateName(opts.name);
  if (nameError) throw new CabinetError(t.invalidName(opts.name, nameError));
  const fw = registry.framework(opts.framework);
  const ctx: Context = { projectName: opts.name, packageName: opts.name, pm: opts.pm };

  const features: Features = {
    rules: opts.rules ?? true,
    examples: opts.examples ?? false,
    lint: opts.lint ?? "none",
    tests: opts.tests ?? false,
  };
  if (!fw.composite) return withProjectFile(registry, opts, { name: opts.name, ...appPlan(registry, opts, ctx, features) });

  const parts: Omit<Plan, "name">[] = [appPlan(registry, opts, ctx, features)];
  for (const [key, type] of [["web", "frontend"], ["api", "backend"]] as const) {
    const sel = opts[key];
    if (!sel) throw new CabinetError(t.compositeNeeds(tr(fw.name), key));
    const sub = registry.framework(sel.framework);
    if (sub.type !== type || sub.composite)
      throw new CabinetError(t.invalidSubFramework(sub.id, type, key));
    parts.push(prefixed(`apps/${key}`, appPlan(registry, sel, { ...ctx, packageName: `${opts.name}-${key}` }, features)));
  }
  return withProjectFile(registry, opts, {
    name: opts.name,
    dirs: parts.flatMap((p) => p.dirs),
    files: parts.flatMap((p) => p.files),
  });
}

/** Añade cabinet.json en la raíz y explica en su ARCHITECTURE.md cómo reproducir el proyecto. */
function withProjectFile(registry: Registry, opts: GenerateOptions, plan: Plan): Plan {
  const files = plan.files.map((f) =>
    f.path === "ARCHITECTURE.md"
      ? { ...f, content: `${f.content.trimEnd()}\n\n## ${t.archDocReproduceTitle}\n\n${t.archDocReproduce}\n` }
      : f,
  );
  files.push({ path: PROJECT_FILE, content: json(toProjectFile(registry, opts)) });
  return { ...plan, files };
}

async function isEmptyDir(path: string): Promise<boolean> {
  try {
    return (await readdir(path)).length === 0;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return true;
    throw e;
  }
}

/** Escribe el plan en `<parentDir>/<plan.name>`. Falla si el destino existe y no está vacío. */
export async function writePlan(plan: Plan, parentDir: string): Promise<string> {
  const target = join(parentDir, plan.name);
  if (!(await isEmptyDir(target)))
    throw new CabinetError(t.dirNotEmpty(target));
  for (const d of plan.dirs) await mkdir(join(target, d), { recursive: true });
  for (const f of plan.files) {
    const path = join(target, f.path);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, f.content);
  }
  return target;
}

/** Sección del README con los comandos de calidad (linter y tests). */
function extrasReadme(fw: Framework, ctx: Context, features: Features): string {
  const run = (s: string) => `${ctx.pm} run ${s}`;
  const lines = [`## ${t.extrasDocTitle}`, ""];
  if (features.lint !== "none") lines.push(t.extrasDocLint(run("lint"), run("format")), t.extrasDocFormatFirst(run("format")));
  if (features.tests) {
    const runner = fw.composite ? "" : { bun: "bun test", node: "node --test", vitest: "Vitest", jest: "Jest" }[testRunner(fw, ctx)];
    lines.push(t.extrasDocTests(run("test"), runner || "workspaces"));
  }
  return `${lines.join("\n")}\n`;
}
