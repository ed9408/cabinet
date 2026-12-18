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
  /**
   * Con código de ejemplo: dónde está el adaptador HTTP (módulo relativo a srcDir, sin extensión) que el
   * punto de entrada debe montar, y en NestJS el módulo a importar.
   */
  example?: { adapter: string; nestModule: string };
}

/**
 * Código de ejemplo de una arquitectura (`--with-examples`). Los imports se escriben como "@/ruta"
 * (relativa a srcDir, sin extensión) y el generador los adapta al framework (alias, .js o relativos).
 */
export interface ExampleSpec {
  /** Flujo del ejemplo por las capas (se explica en ARCHITECTURE.md). */
  description: Text;
  files: FileEntry[];
  /**
   * Backend: módulo que exporta `getUser(id)` y `createUser(input)`, y dónde va el adaptador HTTP del
   * framework. Si la arquitectura ya trae su propio módulo de NestJS (nest-modular), `nestModule`.
   */
  http?: { facade: string; adapter: string; nestModule?: string };
  /** Ruta base de la API de ejemplo, para la documentación ("/users" en backend, "/api/users" en Next/Nuxt). */
  endpoint?: string;
  /**
   * Qué prueba el test de ejemplo (con --tests): una fachada con getUser/createUser, el store del
   * frontend o el servicio de NestJS. En backend se deduce de `http.facade`.
   */
  test?: { kind: "facade" | "store" | "nest-service"; module: string };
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
  /** Extensión de los imports relativos cuando no hay alias (".ts" en Node sin framework). */
  relativeExtension?: string;
  /**
   * Backend: adaptador HTTP de ejemplo que expone `GET /users/:id` y `POST /users` a partir de una
   * fachada con `getUser` y `createUser` (`facade` es el import, p. ej. "@/config/container").
   */
  exampleAdapter?(facade: string, ctx: Context): string;
  /** Si no hay `pathAlias`, por qué el proyecto usa rutas relativas (se explica en ARCHITECTURE.md). */
  noAliasReason?: Text;
  /** Monorepo: además de su arquitectura, se elige un frontend y un backend. */
  composite?: boolean;
  files(ctx: Context): FileEntry[];
  /** `builtin` o la ruta del JSON de usuario (frameworks personalizados). */
  source?: string;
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

/**
 * Elemento que `cabinet add <id> <nombre>` añade a un proyecto existente (una feature, un contexto…).
 * Las rutas siguen las reglas de `tree`; en rutas y contenidos, `{{name}}` es el nombre dado (kebab-case),
 * `{{Name}}` en PascalCase, `{{nameCamel}}` en camelCase y `{{projectName}}` el nombre del proyecto.
 */
export interface ElementSpec {
  /** Id del elemento en la línea de comandos (p. ej. "feature"). */
  id: string;
  description: Text;
  /**
   * Carpeta del elemento, con `{{name}}` (p. ej. "features/{{name}}"); recibe un README. Sin ella, el
   * elemento reparte sus archivos entre las capas (un recurso en Clean) y sus rutas son las de `tree`.
   */
  path?: string;
  /** Si la carpeta del elemento lleva README (por defecto, sí). */
  readme?: boolean;
  /** Partes del nombre separadas por "/" (vertical slice: "users/delete-user"). Por defecto, 1. */
  segments?: number;
  /** Frameworks en los que el nombre necesita al menos dos palabras (componentes de Vue). */
  multiWord?: string[];
  /** Subcarpetas (relativas a `path`), cada una con un README que explica su responsabilidad. */
  dirs?: DirNode[];
  /**
   * Archivos (relativos a `path`). Los imports "@/ruta" se adaptan al framework, como en los ejemplos.
   * Con `frameworks`, el archivo solo se genera en esos frameworks (un componente .tsx, .vue o .svelte).
   */
  files?: { path: string; content: Text; frameworks?: string[] }[];
  /** NestJS: registrar el módulo `{{Name}}Module` (archivo `{{name}}.module.ts` de `path`) en AppModule. */
  nestModule?: boolean;
}

export interface Architecture {
  id: string;
  name: Text;
  description: Text;
  appliesTo: ProjectType[];
  /** Si se indica, solo es compatible con estos frameworks. */
  frameworks?: string[];
  tree: DirNode[];
  /** Código de ejemplo por capa (`--with-examples`). */
  examples?: ExampleSpec;
  /** Reglas de dependencias entre capas (`.dependency-cruiser.json` + script `check:architecture`). */
  rules?: DependencyRule[];
  /** Archivos extra (mismas reglas de ruta que `tree`); el contenido admite `{{projectName}}`. */
  files?: FileEntry[];
  /** Elementos que se pueden añadir después con `cabinet add`. */
  elements?: ElementSpec[];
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
  /** Incluir código de ejemplo por capa (por defecto, no). */
  examples?: boolean;
  /** Linter y formateador (por defecto, ninguno). */
  lint?: "none" | "biome" | "eslint";
  /** Añadir tests con el runner propio del ecosistema (por defecto, no). */
  tests?: boolean;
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
