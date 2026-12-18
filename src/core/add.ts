import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, dirname, join, posix, relative, resolve, sep } from "node:path";
import { t, tr } from "../i18n";
import { rewriteImports } from "./examples";
import { resolveLayerPath } from "./generator";
import { checkCustomTemplates, PROJECT_FILE, readProjectFile, type ProjectFile } from "./project-file";
import type { Registry } from "./registry";
import { render } from "./render";
import { CabinetError, type Architecture, type Context, type ElementSpec, type FileEntry, type Framework } from "./types";

export const APPS = ["web", "api"] as const;
export type App = (typeof APPS)[number];

/** Proyecto generado por cabinet: carpeta raíz y contenido de su cabinet.json. */
export interface Project {
  root: string;
  file: Partial<ProjectFile>;
  warnings: string[];
}

/** Busca cabinet.json en `from` o en sus carpetas superiores (como git con .git). */
export async function findProject(from: string): Promise<Project> {
  let dir = resolve(from);
  while (!existsSync(join(dir, PROJECT_FILE))) {
    const parent = dirname(dir);
    if (parent === dir) throw new CabinetError(t.addNoProject(PROJECT_FILE));
    dir = parent;
  }
  const { file, warnings } = await readProjectFile(join(dir, PROJECT_FILE));
  return { root: dir, file, warnings };
}

/** Una app del proyecto donde se pueden añadir elementos (en un monorepo: la raíz, web y api). */
export interface Target {
  app?: App;
  /** Carpeta de la app respecto a la raíz ("" o "apps/web"). */
  prefix: string;
  fw: Framework;
  arch: Architecture;
}

export function projectTargets(registry: Registry, file: Partial<ProjectFile>): Target[] {
  checkCustomTemplates(registry, file);
  const target = (framework: string, arch: string, app?: App): Target => ({
    app,
    prefix: app ? `apps/${app}` : "",
    fw: registry.framework(framework),
    arch: registry.arch(arch, framework),
  });
  const targets = [target(file.framework!, file.arch!)];
  for (const app of APPS) {
    const sel = file[app];
    if (sel) targets.push(target(sel.framework, sel.arch, app));
  }
  return targets;
}

/** App en la que está la carpeta actual dentro de un monorepo (`apps/web/src` → "web"). */
export function currentApp(root: string, cwd: string): App | undefined {
  const [first, second] = relative(root, resolve(cwd)).split(sep);
  return first === "apps" && APPS.includes(second as App) ? (second as App) : undefined;
}

export interface ElementChoice {
  target: Target;
  element: ElementSpec;
}

/** Elementos disponibles en el proyecto (de todas sus apps, o solo de `app`). */
export function availableElements(targets: Target[], app?: App): ElementChoice[] {
  return targets
    .filter((target) => !app || target.app === app)
    .flatMap((target) => (target.arch.elements ?? []).map((element) => ({ target, element })));
}

/** Valida `--app`: solo en un monorepo, y "web" o "api". */
export function checkApp(targets: Target[], app: string | undefined): asserts app is App | undefined {
  if (app === undefined) return;
  if (targets.length === 1) throw new CabinetError(t.addAppNotMonorepo);
  if (!APPS.includes(app as App)) throw new CabinetError(t.invalidFlagValue("app", app, [...APPS]));
}

/**
 * Elige dónde añadir el elemento `id`. Con `--app`, en esa app; si no, donde exista, prefiriendo la
 * app en la que está la carpeta actual. Devuelve varias opciones si sigue siendo ambiguo.
 */
export function resolveElement(
  targets: Target[],
  id: string,
  opts: { app?: string; cwdApp?: App } = {},
): ElementChoice[] {
  checkApp(targets, opts.app);
  const all = availableElements(targets, opts.app as App | undefined);
  const matches = all.filter((c) => c.element.id === id);
  if (!matches.length) throw new CabinetError(t.addUnknownElement(id, describeElements(all)));
  const here = matches.filter((c) => c.target.app === opts.cwdApp);
  return here.length === 1 ? here : matches;
}

/** "feature, entity (apps/web), package" para los mensajes de error. */
export function describeElements(choices: ElementChoice[]): string[] {
  return choices.map(({ target, element }) => (target.app ? `${element.id} (${target.prefix})` : element.id));
}

const SEGMENT_RE = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

/** Devuelve un mensaje de error o `undefined` si el nombre es válido para el elemento. */
export function validateElementName(name: string, element: ElementSpec, frameworkId?: string): string | undefined {
  const segments = element.segments ?? 1;
  const parts = name.split("/");
  if (parts.length !== segments || !parts.every((p) => SEGMENT_RE.test(p)))
    return segments === 1 ? t.addNameFormat : t.addNameSegments(segments);
  const last = parts.at(-1)!;
  if (frameworkId && element.multiWord?.includes(frameworkId) && !last.includes("-")) return t.addNameMultiWord(last);
  // El nombre en PascalCase da nombre a interfaces y clases: no puede tapar un global (Map, Date, Event…).
  const Name = pascal(last);
  if (usesName(element) && Name in globalThis) return t.addNameGlobal(Name);
}

/** Si el elemento usa `{{Name}}` como identificador en sus archivos. */
const usesName = (element: ElementSpec) =>
  (element.files ?? []).some((f) => /\{\{\s*Name\s*\}\}/.test(typeof f.content === "string" ? f.content : f.content.en));

const pascal = (s: string) => s.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase());

/** Variables de rutas y contenidos: `{{name}}`, `{{Name}}`, `{{nameCamel}}` y `{{projectName}}`. */
export function nameVars(name: string, projectName: string): Record<string, string> {
  const last = name.split("/").at(-1)!;
  const Name = pascal(last);
  return { name, Name, nameCamel: Name[0]!.toLowerCase() + Name.slice(1), projectName };
}

export interface AddPlan {
  /** Carpeta del elemento, relativa a la raíz del proyecto (sin ella, el elemento se reparte entre capas). */
  path?: string;
  dirs: string[];
  files: FileEntry[];
  /** NestJS: archivo AppModule a modificar y cómo registrar el módulo. */
  nest?: { file: string; className: string; importLine: string };
}

/** Construye en memoria lo que añade el elemento (rutas relativas a la raíz del proyecto). */
export function buildAddPlan(choice: ElementChoice, name: string, file: Partial<ProjectFile>, root: string): AddPlan {
  const { target, element } = choice;
  const { fw, arch } = target;
  const error = validateElementName(name, element, fw.id);
  if (error) throw new CabinetError(t.invalidName(name, error));

  const projectName = file.name ?? basename(root);
  const vars = nameVars(name, projectName);
  const ctx: Context = {
    projectName,
    packageName: target.app ? `${projectName}-${target.app}` : projectName,
    pm: file.pm ?? "npm",
  };
  const at = (p: string) => (target.prefix ? `${target.prefix}/${p}` : p);
  const base = element.path ? render(element.path, vars) : "";
  const resolveIn = (p: string) => resolveLayerPath(base && p ? `${base}/${p}` : base || p, fw.srcDir);
  const elementDir = base ? resolveIn("") : undefined;

  const files: FileEntry[] = [];
  const dirs: string[] = [];
  if (elementDir) {
    dirs.push(elementDir);
    if (element.readme !== false)
      files.push({ path: `${elementDir}/README.md`, content: readme(elementDir, tr(element.description), arch) });
  }
  for (const d of element.dirs ?? []) {
    const path = resolveIn(d.path);
    dirs.push(path);
    files.push({ path: `${path}/README.md`, content: readme(path, tr(d.description), arch) });
  }
  for (const f of element.files ?? []) {
    if (f.frameworks && !f.frameworks.includes(fw.id)) continue;
    const path = resolveIn(render(f.path, vars));
    let content = render(tr(f.content), vars);
    if (/\.(ts|tsx|vue|svelte)$/.test(path)) content = sortImports(rewriteImports(content, path, fw, ctx));
    if (file.lint === "biome" && /\.(vue|svelte)$/.test(path)) content = unindentScript(content);
    files.push({ path, content });
  }

  // Un elemento sin archivos para este framework (p. ej. un componente en un framework personalizado).
  if (!files.length) throw new CabinetError(t.addNoFilesForFramework(element.id, tr(fw.name)));

  let nest: AddPlan["nest"];
  if (element.nestModule) {
    const appModule = posix.join(fw.srcDir, "app.module.ts");
    const className = `${vars.Name}Module`;
    const source = `@/${posix.relative(fw.srcDir, `${elementDir}/${name.split("/").at(-1)}.module`)}`;
    nest = {
      file: at(appModule),
      className,
      importLine: rewriteImports(`import { ${className} } from "${source}";`, appModule, fw, ctx),
    };
  }

  return {
    ...(elementDir && { path: at(elementDir) }),
    dirs: dirs.map(at),
    files: files.map((f) => ({ ...f, path: at(f.path) })),
    ...(nest && { nest }),
  };
}

/**
 * Biome formatea el `<script>` de .vue y .svelte sin sangría, mientras que Prettier (y el estilo de
 * Svelte y Vue) lo sangra: con Biome se quita para que `lint` pase sin `format`.
 */
export function unindentScript(content: string): string {
  return content.replace(/(<script[^>]*>\n)([\s\S]*?)(<\/script>)/g, (_, open: string, body: string, close: string) =>
    open + body.replace(/^ {2}/gm, "") + close,
  );
}

/** Grupo de un import según Biome: node:, paquetes, alias (@/, #, ~) y rutas relativas. */
function importRank(source: string): number {
  if (/^[a-z]+:/.test(source)) return 0;
  if (/^(@\/|#|~)/.test(source)) return 2;
  if (source.startsWith(".")) return 3;
  return 1;
}

/** Compara dos orígenes como organizeImports de Biome: por grupo y, en las rutas, las más lejanas antes. */
function compareSources(a: string, b: string): number {
  const rank = importRank(a) - importRank(b);
  if (rank) return rank;
  const up = (s: string) => s.match(/^(\.\.\/)*/)![0].length;
  return up(b) - up(a) || (a < b ? -1 : a > b ? 1 : 0);
}

/**
 * Ordena el bloque de imports de una línea del principio del archivo, como lo dejaría el formateador
 * (al reescribir "@/…" como rutas relativas cambia el orden). En .vue y .svelte no hay imports al inicio.
 */
export function sortImports(content: string): string {
  const lines = content.split("\n");
  const start = lines.findIndex((l) => !l.startsWith("//"));
  let end = start;
  while (end < lines.length && /^import\b.*["'];$/.test(lines[end]!)) end++;
  if (end - start < 2) return content;
  const from = (l: string) => l.match(/["']([^"']+)["'];$/)![1]!;
  const block = lines.slice(start, end).sort((a, b) => compareSources(from(a), from(b)));
  return [...lines.slice(0, start), ...block, ...lines.slice(end)].join("\n");
}

function readme(dir: string, description: string, arch: Architecture): string {
  return `# ${dir}\n\n${description}\n\n${t.layerNote(tr(arch.name))}\n`;
}

/**
 * Registra un módulo en el `@Module` de AppModule: añade el import (en orden, como lo deja el
 * formateador) y el módulo a `imports`. Devuelve `undefined` si no reconoce el archivo.
 */
export function registerNestModule(source: string, className: string, importLine: string): string | undefined {
  if (new RegExp(`\\b${className}\\b`).test(source)) return source;
  const decorator = source.indexOf("@Module(");
  if (decorator === -1) return undefined;

  let out: string;
  const after = source.slice(decorator);
  const imports = after.match(/imports\s*:\s*\[([^\]]*)\]/);
  if (imports) {
    const inner = imports[1]!;
    let next: string;
    if (!inner.trim()) next = className;
    else if (inner.includes("\n")) {
      const indent = inner.match(/\n([ \t]+)\S/)?.[1] ?? "  ";
      const trailing = inner.match(/\s*$/)![0];
      const body = inner.trimEnd();
      next = `${body.endsWith(",") ? body : `${body},`}\n${indent}${className},${trailing}`;
    } else next = `${inner.replace(/,?\s*$/, "")}, ${className}`;
    out = source.slice(0, decorator) + after.replace(imports[0], `imports: [${next}]`);
  } else {
    const open = after.match(/^@Module\(\{([ \t]*\n([ \t]+))?/);
    if (!open) return undefined;
    const insert = open[1] ? `@Module({\n${open[2]}imports: [${className}],\n${open[2]}` : `@Module({ imports: [${className}], `;
    const rest = after.slice(open[0].length).replace(/^\s*/, "");
    // `@Module({})`: sin más propiedades, sin la coma final.
    out = source.slice(0, decorator) + (rest.startsWith("})") ? `@Module({ imports: [${className}] ${rest}` : insert + rest);
  }
  return insertImport(expandLongDecorator(out), importLine);
}

/** Ancho de línea de Biome y Prettier en los proyectos generados. */
const LINE_WIDTH = 100;

/** Si `@Module({ … })` en una línea supera el ancho, lo parte en una propiedad por línea, como el formateador. */
function expandLongDecorator(source: string): string {
  return source.replace(/^([ \t]*)@Module\(\{ (.*) \}\)$/m, (line, indent: string, body: string) => {
    if (line.length <= LINE_WIDTH) return line;
    const props: string[] = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < body.length; i++) {
      const c = body[i]!;
      if ("([{".includes(c)) depth++;
      else if (")]}".includes(c)) depth--;
      else if (c === "," && depth === 0) {
        props.push(body.slice(start, i).trim());
        start = i + 1;
      }
    }
    props.push(body.slice(start).trim());
    return `${indent}@Module({\n${props.filter(Boolean).map((p) => `${indent}  ${p},`).join("\n")}\n${indent}})`;
  });
}

/** Inserta un import entre los relativos, ordenado por ruta (como organizeImports de Biome). */
function insertImport(source: string, importLine: string): string {
  const from = (line: string) => line.match(/from\s+["']([^"']+)["']/)?.[1] ?? "";
  const target = from(importLine);
  const lines = source.split("\n");
  const importIdx = lines.flatMap((l, i) => (/^import\b.*["'];?\s*$/.test(l) ? [i] : []));
  const before = importIdx.find((i) => from(lines[i]!).startsWith(".") && from(lines[i]!) > target);
  const at = before ?? (importIdx.length ? importIdx.at(-1)! + 1 : 0);
  lines.splice(at, 0, importLine);
  return lines.join("\n");
}

/** Escribe el plan en el proyecto. Falla, sin escribir nada, si el elemento ya existe. */
export async function writeAddPlan(plan: AddPlan, root: string): Promise<{ nestRegistered?: boolean }> {
  if (plan.path && existsSync(join(root, plan.path))) throw new CabinetError(t.addExists(plan.path));
  const existing = plan.files.find((f) => existsSync(join(root, f.path)));
  if (existing) throw new CabinetError(t.addExists(existing.path));

  let nestSource: string | undefined;
  if (plan.nest) {
    const path = join(root, plan.nest.file);
    const current = existsSync(path) ? await readFile(path, "utf8") : undefined;
    nestSource = current && registerNestModule(current, plan.nest.className, plan.nest.importLine);
  }
  for (const d of plan.dirs) await mkdir(join(root, d), { recursive: true });
  for (const f of plan.files) {
    const path = join(root, f.path);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, f.content, { flag: "wx" });
  }
  if (!plan.nest) return {};
  if (nestSource !== undefined) await writeFile(join(root, plan.nest.file), nestSource);
  return { nestRegistered: nestSource !== undefined };
}
