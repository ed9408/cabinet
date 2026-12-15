import { spawnSync } from "node:child_process";
import { RUNTIMES, type Runtime } from "./types";

// `bun run` añade al PATH un `node` que en realidad es Bun: se descarta comprobando process.versions.bun.
const PROBES: Record<Runtime, string[]> = {
  bun: ["--version"],
  node: ["-e", "process.exit(process.versions.bun ? 1 : 0)"],
};

const isInstalled = (runtime: Runtime) => {
  try {
    return spawnSync(runtime, PROBES[runtime], { stdio: "ignore", timeout: 5000 }).status === 0;
  } catch {
    return false;
  }
};

let cache: Set<Runtime> | undefined;

/** Runtimes de JavaScript instalados en el equipo (bun, node). */
export function detectRuntimes(): Set<Runtime> {
  return (cache ??= new Set(RUNTIMES.filter(isInstalled)));
}
