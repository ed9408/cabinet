import { readFile } from "node:fs/promises";
import { z } from "zod";
import { version as cabinetVersion } from "../../package.json";
import { lang, t } from "../i18n";
import type { Registry } from "./registry";
import { compareVersions } from "./runtime";
import { CabinetError, PACKAGE_MANAGERS, type GenerateOptions } from "./types";

/** Nombre del archivo que describe un proyecto generado (en su raíz). */
export const PROJECT_FILE = "cabinet.json";

/**
 * Contenido de cabinet.json: lo que define la estructura del proyecto (no las acciones sobre el equipo,
 * como git o instalar dependencias). Las mejoras futuras (reglas, ejemplos, extras) añadirán campos.
 */
export interface ProjectFile {
  /** Versión de cabinet que generó el proyecto. */
  cabinet: string;
  name: string;
  framework: string;
  arch: string;
  pm: GenerateOptions["pm"];
  web?: { framework: string; arch: string };
  api?: { framework: string; arch: string };
  /** Si se generaron las reglas de dependencias entre capas. */
  rules: boolean;
  /** Si se incluyó código de ejemplo por capa. */
  examples: boolean;
  /** Linter y formateador elegido. */
  lint: "none" | "biome" | "eslint";
  /** Si se añadieron tests. */
  tests: boolean;
  /** Ids de los frameworks y arquitecturas que vienen de plantillas personalizadas (no incluidos en cabinet). */
  customTemplates?: string[];
}

export function toProjectFile(registry: Registry, opts: GenerateOptions): ProjectFile {
  const archIds = [opts.arch, opts.web?.arch, opts.api?.arch].filter((a): a is string => !!a);
  const fwIds = [opts.framework, opts.web?.framework, opts.api?.framework].filter((f): f is string => !!f);
  const custom = [
    ...new Set([
      ...fwIds.filter((id) => registry.framework(id).source !== "builtin"),
      ...archIds.filter((id) => registry.arch(id).source !== "builtin"),
    ]),
  ];
  return {
    cabinet: cabinetVersion,
    name: opts.name,
    framework: opts.framework,
    arch: opts.arch,
    pm: opts.pm,
    rules: opts.rules ?? true,
    examples: opts.examples ?? false,
    lint: opts.lint ?? "none",
    tests: opts.tests ?? false,
    ...(opts.web && { web: opts.web }),
    ...(opts.api && { api: opts.api }),
    ...(custom.length && { customTemplates: custom }),
  };
}

function schema() {
  z.config(lang === "es" ? z.locales.es() : z.locales.en());
  const app = z.object({ framework: z.string().min(1), arch: z.string().min(1) });
  return z.looseObject({
    cabinet: z.string().optional(),
    name: z.string().min(1).optional(),
    framework: z.string().min(1),
    arch: z.string().min(1),
    pm: z.enum(PACKAGE_MANAGERS).optional(),
    rules: z.boolean().optional(),
    examples: z.boolean().optional(),
    lint: z.enum(["none", "biome", "eslint"]).optional(),
    tests: z.boolean().optional(),
    web: app.optional(),
    api: app.optional(),
    customTemplates: z.array(z.string()).optional(),
  });
}

const KNOWN = new Set(["cabinet", "name", "framework", "arch", "pm", "rules", "examples", "lint", "tests", "web", "api", "customTemplates"]);

/** Lee y valida un cabinet.json. Los campos desconocidos (de versiones más nuevas) se avisan, no fallan. */
export async function readProjectFile(path: string): Promise<{ file: Partial<ProjectFile>; warnings: string[] }> {
  let raw: string;
  try {
    raw = await readFile(path, "utf8");
  } catch {
    throw new CabinetError(t.fromNotFound(path));
  }
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    throw new CabinetError(t.fromInvalidJson(path, (e as Error).message));
  }
  const result = schema().safeParse(data);
  if (!result.success)
    throw new CabinetError(
      t.fromInvalid(path, result.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)),
    );

  const warnings: string[] = [];
  const file = result.data as Partial<ProjectFile>;
  if (file.cabinet && compareVersions(file.cabinet.split("-")[0]!, cabinetVersion.split("-")[0]!) > 0)
    warnings.push(t.fromNewerVersion(file.cabinet, cabinetVersion));
  const unknown = Object.keys(result.data).filter((k) => !KNOWN.has(k));
  if (unknown.length) warnings.push(t.fromUnknownKeys(unknown));
  return { file, warnings };
}

/** Si una arquitectura del archivo es una plantilla personalizada que no está instalada aquí, lo explica. */
export function checkCustomTemplates(registry: Registry, file: Partial<ProjectFile>) {
  const missing = (file.customTemplates ?? []).filter(
    (id) => !registry.architectures.some((a) => a.id === id) && !registry.frameworks.some((f) => f.id === id),
  );
  if (missing.length) throw new CabinetError(t.fromMissingTemplates(missing));
}
