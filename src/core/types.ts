import type { Text } from "../i18n";

export const RUNTIMES = ["bun", "node"] as const;
export type Runtime = (typeof RUNTIMES)[number];

export const PROJECT_TYPES = ["frontend", "backend", "fullstack"] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];

export const PACKAGE_MANAGERS = ["bun", "npm", "pnpm"] as const;
export type PackageManager = (typeof PACKAGE_MANAGERS)[number];

export const TYPE_LABELS: Record<ProjectType, string> = {
  frontend: "Frontend",
  backend: "Backend",
  fullstack: "Full stack",
};

/** Archivo a generar. `path` es relativo a la raíz del proyecto (o de la app en un monorepo). */
export interface FileEntry {
  path: string;
  content: string;
}

export interface Context {
  /** Nombre del proyecto (carpeta raíz). */
  projectName: string;
  /** Nombre del paquete de esta app (en un monorepo, p. ej. `mi-app-web`). */
  packageName: string;
  pm: PackageManager;
}

export interface Framework {
  id: string;
  name: Text;
  description: Text;
  type: ProjectType;
  /** Proyecto sin framework: solo se sugiere si este runtime está instalado. */
  runtime?: Runtime;
  /** Carpeta donde se monta el árbol de la arquitectura (p. ej. `src`, `app`). */
  srcDir: string;
  /**
   * Alias de importación hacia `srcDir` ya configurado en el proyecto (p. ej. "@/"). Sin él, el
   * proyecto usa rutas relativas (Node sin framework: Node no resuelve los alias de tsconfig).
   */
  pathAlias?: string;
  /**
   * Extensión obligatoria en los imports con alias (".js" en Node con módulos ES, `NodeNext`), o "" si
   * no hace falta. Depende del contexto porque Express y Hono cambian de runtime según el gestor.
   */
  aliasExtension?(ctx: Context): string;
  /** Si no hay `pathAlias`, por qué el proyecto usa rutas relativas (se explica en ARCHITECTURE.md). */
  noAliasReason?: Text;
  /** Monorepo: además de su arquitectura, se elige un frontend y un backend. */
  composite?: boolean;
  files(ctx: Context): FileEntry[];
}

/** Carpeta (capa) de una arquitectura. Se genera con un README que explica su responsabilidad. */
export interface DirNode {
  /** Relativo a `framework.srcDir`; si empieza por `~/` es relativo a la raíz del proyecto. */
  path: string;
  description: Text;
}

/**
 * Regla de dependencias entre capas (se comprueba con dependency-cruiser): los archivos que encajan con
 * `from` no pueden importar archivos que encajen con `to` (salvo los de `toNot`). Son expresiones
 * regulares relativas a `framework.srcDir` (o a la raíz si empiezan por `~/`); en `to`/`toNot`, `$1`,
 * `$2`… son los grupos de `from`.
 */
export interface DependencyRule {
  name: string;
  description: Text;
  from: string;
  to: string;
  toNot?: string;
  severity?: "error" | "warn";
}

export interface Architecture {
  id: string;
  name: Text;
  description: Text;
  appliesTo: ProjectType[];
  /** Si se indica, solo es compatible con estos frameworks. */
  frameworks?: string[];
  tree: DirNode[];
  /** Reglas de dependencias entre capas (`.dependency-cruiser.json` + script `check:architecture`). */
  rules?: DependencyRule[];
  /** Archivos extra (mismas reglas de ruta que `tree`); el contenido admite `{{projectName}}`. */
  files?: FileEntry[];
  /** `builtin` o la ruta del JSON de usuario. */
  source?: string;
}

export interface AppSelection {
  framework: string;
  arch: string;
}

export interface GenerateOptions extends AppSelection {
  name: string;
  pm: PackageManager;
  /** Generar las reglas de dependencias entre capas (por defecto, sí). */
  rules?: boolean;
  /** Solo para frameworks `composite` (monorepo). */
  web?: AppSelection;
  api?: AppSelection;
}

export interface Plan {
  name: string;
  /** Directorios a crear (relativos a la raíz del proyecto). */
  dirs: string[];
  files: FileEntry[];
}

export class CabinetError extends Error {
  override name = "CabinetError";
}
