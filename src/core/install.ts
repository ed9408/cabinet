import { realpathSync } from "node:fs";

/**
 * Cómo se instaló cabinet:
 * - `homebrew`: ejecutable compilado dentro de un Cellar de Homebrew.
 * - `script`: ejecutable compilado instalado con install.sh / install.ps1 (o copiado a mano).
 * - `npm`: paquete `cabinet-cli` (npm, pnpm, bun add -g, npx/bunx).
 * - `source`: ejecutado desde el código fuente (desarrollo).
 */
export type InstallMethod = "homebrew" | "script" | "npm" | "source";

export interface InstallInfo {
  method: InstallMethod;
  /** Ruta del ejecutable (compilado) o del script en ejecución. */
  path: string;
}

/** Clasificación pura, a partir de lo que ve el proceso (separada para poder probarla). */
export function classifyInstall(execPath: string, script: string): InstallInfo {
  const norm = (p: string) => p.replace(/\\/g, "/");
  // Bun sirve el código de un ejecutable compilado desde un sistema de archivos virtual.
  const compiled = /^\/\$bunfs\/|~BUN\//.test(norm(script));
  if (compiled)
    return { method: /\/Cellar\/|\/homebrew\//i.test(norm(execPath)) ? "homebrew" : "script", path: execPath };
  return { method: norm(script).includes("/node_modules/") ? "npm" : "source", path: script };
}

export function detectInstall(): InstallInfo {
  const real = (p: string) => {
    try {
      return realpathSync(p); // /opt/homebrew/bin/cabinet → /opt/homebrew/Cellar/cabinet/x.y.z/bin/cabinet
    } catch {
      return p;
    }
  };
  const script = process.argv[1] ?? "";
  return classifyInstall(real(process.execPath), script.startsWith("/$bunfs/") ? script : real(script));
}
