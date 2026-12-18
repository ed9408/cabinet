import { existsSync, readdirSync, statSync } from "node:fs";
import { mkdir, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { t } from "../i18n";
import { exec } from "./exec";
import { CabinetError } from "./types";

/**
 * Repositorios git de plantillas (`cabinet templates add <url>`): cada uno se clona en una subcarpeta
 * de la carpeta de plantillas. Las plantillas son solo datos (JSON): de un repositorio no se ejecuta nada.
 */

/** JSON habituales en un repositorio que no son plantillas. */
const NOT_TEMPLATES = /^(package|package-lock|tsconfig.*|jsconfig|biome|renovate|cabinet|\..*)\.json$/;

const jsonIn = (dir: string) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => f.endsWith(".json") && !NOT_TEMPLATES.test(f))
        .sort()
        .map((f) => join(dir, f))
    : [];

/** Plantillas de una carpeta de repositorio: los JSON de su raíz y de su carpeta `templates/`. */
export const templateFilesIn = (dir: string) => [...jsonIn(dir), ...jsonIn(join(dir, "templates"))];

/** Subcarpetas de la carpeta de plantillas (repositorios clonados u organizados a mano). */
export function subdirs(templatesDir: string): string[] {
  if (!existsSync(templatesDir)) return [];
  return readdirSync(templatesDir)
    .filter((f) => !f.startsWith(".") && statSync(join(templatesDir, f)).isDirectory())
    .sort();
}

const NAME_RE = /^[a-z0-9][a-z0-9._-]*$/;

/** Nombre local de un repositorio a partir de su URL ("https://…/equipo/arquitecturas.git" → "arquitecturas"). */
export function repoName(url: string): string {
  const last = url.replace(/[/\\]+$/, "").split(/[/\\:]/).at(-1) ?? "";
  return last.replace(/\.git$/, "").toLowerCase();
}

export function checkRepoName(name: string): string {
  if (!NAME_RE.test(name)) throw new CabinetError(t.tplRepoBadName(name));
  return name;
}

/** Git sin preguntar credenciales por terminal: si un repositorio privado las necesita, falla con un error. */
const GIT_ENV = { GIT_TERMINAL_PROMPT: "0" };
const git = (args: string[], cwd: string) => exec("git", args, cwd, GIT_ENV);

/**
 * Clona un repositorio en `<dir>/<name>`. Se clona primero en una carpeta temporal y solo se instala si
 * `validate` lo acepta (por ejemplo, si contiene al menos una plantilla válida); si no, se borra.
 */
export async function cloneRepo<T>(
  dir: string,
  url: string,
  opts: { name?: string; ref?: string },
  validate: (cloneDir: string) => Promise<T>,
): Promise<{ name: string; path: string; result: T }> {
  const name = checkRepoName(opts.name ?? repoName(url));
  const target = join(dir, name);
  if (existsSync(target)) throw new CabinetError(t.tplRepoExists(name));
  await mkdir(dir, { recursive: true });
  const tmp = join(dir, `.tmp-${name}-${process.pid}`);
  await rm(tmp, { recursive: true, force: true });
  try {
    // "--" antes de la URL: aunque empiece por "-", git no la interpreta como una opción.
    await git(["clone", "--depth", "1", ...(opts.ref ? ["--branch", opts.ref] : []), "--", url, tmp], dir);
    const result = await validate(tmp);
    await rename(tmp, target);
    return { name, path: target, result };
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

export interface RepoInfo {
  name: string;
  path: string;
  url: string;
  commit: string;
}

/** Repositorios instalados (las subcarpetas que son clones de git). */
export async function listRepos(dir: string): Promise<RepoInfo[]> {
  const repos: RepoInfo[] = [];
  for (const name of subdirs(dir)) {
    const path = join(dir, name);
    if (!existsSync(join(path, ".git"))) continue;
    const url = await git(["remote", "get-url", "origin"], path).catch(() => "");
    const commit = await git(["rev-parse", "--short", "HEAD"], path).catch(() => "");
    repos.push({ name, path, url: url.trim(), commit: commit.trim() });
  }
  return repos;
}

function repoPath(dir: string, name: string): string {
  const path = join(dir, checkRepoName(name));
  if (!existsSync(join(path, ".git"))) throw new CabinetError(t.tplRepoNotFound(name));
  return path;
}

/** Actualiza un repositorio (`git pull --ff-only`) y devuelve el commit anterior y el nuevo. */
export async function updateRepo(dir: string, name: string): Promise<{ before: string; after: string }> {
  const path = repoPath(dir, name);
  const head = async () => (await git(["rev-parse", "--short", "HEAD"], path)).trim();
  const before = await head();
  await git(["pull", "--ff-only"], path);
  return { before, after: await head() };
}

export async function removeRepo(dir: string, name: string): Promise<void> {
  await rm(repoPath(dir, name), { recursive: true, force: true });
}
