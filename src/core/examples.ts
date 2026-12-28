import { posix } from "node:path";
import { t, tr } from "../i18n";
import type { Architecture, Context, Framework } from "./types";

/** Frontends compilados con Vite, donde los ejemplos leen la URL de la API de `VITE_API_URL`. */
const VITE_FRONTENDS = ["react", "vue", "svelte", "solid", "vanilla"];

/** Módulo de NestJS que crea el adaptador genérico (las arquitecturas que no traen el suyo). */
const NEST_ADAPTER_MODULE = "UsersHttpModule";

/** Contexto de ejemplo para un framework y arquitectura, si el framework monta rutas (backend). */
export function exampleContext(arch: Architecture, fw: Framework): Context["example"] {
  const http = arch.examples?.http;
  if (!http || !fw.exampleAdapter) return undefined;
  return { adapter: http.adapter, nestModule: http.nestModule ?? NEST_ADAPTER_MODULE };
}

/**
 * Archivos de ejemplo de la arquitectura (rutas aún sin resolver, como en `tree`) más el adaptador
 * HTTP del framework, si corresponde.
 */
export function exampleFiles(arch: Architecture, fw: Framework, ctx: Context): { path: string; content: string }[] {
  const spec = arch.examples;
  if (!spec) return [];
  // La URL de la API sale de una variable de Vite; sin Vite (Angular, frameworks personalizados) queda fija.
  const files = VITE_FRONTENDS.includes(fw.id)
    ? [...spec.files]
    : spec.files.map((f) => ({ ...f, content: f.content.replaceAll('import.meta.env.VITE_API_URL ?? "/api"', '"/api"') }));
  // nest-modular trae su propio módulo; el resto de backends usan el adaptador de su framework.
  if (spec.http && fw.exampleAdapter && !spec.http.nestModule)
    files.push({ path: `${spec.http.adapter}.ts`, content: fw.exampleAdapter(`@/${spec.http.facade}`, ctx) });
  return files;
}

/**
 * Adapta los imports "@/ruta" (relativa a srcDir, sin extensión) al framework: alias con la extensión
 * que exija (".js" en Node con NodeNext) o, sin alias, ruta relativa (con ".ts" en Node sin framework).
 */
export function rewriteImports(content: string, filePath: string, fw: Framework, ctx: Context): string {
  return content.replace(/(\bfrom\s+|\bimport\s+)(["'])@\/([^"']+)\2/g, (_, kw: string, q: string, target: string) => {
    if (fw.pathAlias) return `${kw}${q}${fw.pathAlias}${target}${fw.aliasExtension?.(ctx) ?? ""}${q}`;
    let rel = posix.relative(posix.dirname(filePath), posix.join(fw.srcDir, target));
    if (!rel.startsWith(".")) rel = `./${rel}`;
    return `${kw}${q}${rel}${fw.relativeExtension ?? ""}${q}`;
  });
}

/** Sección "Código de ejemplo" de ARCHITECTURE.md. */
export function examplesDocSection(arch: Architecture): string[] {
  const spec = arch.examples;
  if (!spec) return [];
  const endpoint = spec.endpoint ?? (spec.http ? "/users" : undefined);
  const lines = [`## ${t.archDocExamplesTitle}`, "", tr(spec.description), ""];
  if (endpoint) {
    const base = `http://localhost:3000${endpoint}`;
    lines.push(
      t.archDocExamplesTry,
      "",
      "```bash",
      `curl -X POST ${base} -H "content-type: application/json" -d '{"name":"Ada","email":"ada@example.com"}'`,
      `curl ${base}/<id>`,
      "```",
      "",
    );
  }
  lines.push(t.archDocExamplesNote, "");
  return lines;
}

/** Si un framework/arquitectura tiene código de ejemplo que ofrecer. */
export const hasExamples = (arch: Architecture) => !!arch.examples;
