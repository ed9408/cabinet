import { spawnSync } from "node:child_process";
import { PACKAGE_MANAGERS, RUNTIMES, type PackageManager, type Runtime } from "./types";

interface Probe {
  args: string[];
  /** En Windows npm y pnpm son scripts .cmd: solo se encuentran a través del shell. */
  shell?: boolean;
}

const PROBES: Record<string, Probe> = {
  bun: { args: ["--version"] },
  // `bun run` añade al PATH un `node` que en realidad es Bun: se descarta comprobando process.versions.bun.
  node: { args: ["-e", "if (process.versions.bun) process.exit(1); console.log(process.version)"] },
  npm: { args: ["--version"], shell: true },
  pnpm: { args: ["--version"], shell: true },
  git: { args: ["--version"] },
};

const versions = new Map<string, string | undefined>();

export type Tool = Runtime | PackageManager | "git";

/** Versión instalada de una herramienta (bun, node, npm, pnpm, git) o `undefined` si no está disponible. */
export function toolVersion(tool: Tool): string | undefined {
  if (!versions.has(tool)) {
    const probe = PROBES[tool]!;
    let version: string | undefined;
    try {
      const result = spawnSync(tool, probe.args, {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
        timeout: 5000,
        shell: probe.shell && process.platform === "win32",
      });
      // "v22.18.0", "1.4.4", "git version 2.54.0 (Apple Git-157)" → número de versión.
      if (result.status === 0) version = result.stdout.match(/\d+\.\d+(\.\d+)?/)?.[0] ?? "?";
    } catch {
      version = undefined;
    }
    versions.set(tool, version);
  }
  return versions.get(tool);
}

/** Runtimes de JavaScript instalados en el equipo (bun, node). */
export const detectRuntimes = (): Set<Runtime> => new Set(RUNTIMES.filter((r) => toolVersion(r)));

/** Gestores de paquetes instalados en el equipo (bun, npm, pnpm). */
export const detectPackageManagers = (): Set<PackageManager> =>
  new Set(PACKAGE_MANAGERS.filter((m) => toolVersion(m)));

/**
 * Gestor por defecto: el preferido si está instalado; si no, el primero instalado en el orden
 * bun → npm → pnpm; `bun` si no hay ninguno.
 */
export const defaultPackageManager = (installed: Set<PackageManager>, preferred?: PackageManager): PackageManager =>
  preferred && installed.has(preferred) ? preferred : (PACKAGE_MANAGERS.find((m) => installed.has(m)) ?? "bun");

/** Compara versiones "a.b.c": negativo si a < b, 0 si iguales, positivo si a > b. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d;
  }
  return 0;
}
