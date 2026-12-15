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
};

const versions = new Map<string, string | undefined>();

/** Versión instalada de una herramienta (bun, node, npm, pnpm) o `undefined` si no está disponible. */
export function toolVersion(tool: Runtime | PackageManager): string | undefined {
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
      if (result.status === 0) version = result.stdout.trim().replace(/^v/, "") || "?";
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
