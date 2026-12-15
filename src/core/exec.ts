import { spawn } from "node:child_process";
import { t } from "../i18n";
import { CabinetError } from "./types";

/**
 * En Windows, npm y pnpm son scripts .cmd y solo se pueden lanzar a través del shell. El resto (git,
 * bun, brew) NO debe usarlo: con `shell: true` Node pasa los argumentos al shell sin escaparlos, y un
 * argumento con espacios (p. ej. el mensaje de `git commit -m`) se parte en varios (INC-016).
 */
export const needsShell = (cmd: string, platform: string = process.platform) =>
  platform === "win32" && ["npm", "pnpm", "npx"].includes(cmd);

/** Ejecuta un comando capturando su salida; lanza CabinetError con stderr si falla. */
export function exec(cmd: string, args: string[], cwd: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, stdio: ["ignore", "pipe", "pipe"], shell: needsShell(cmd) });
    let output = "";
    child.stdout.on("data", (d) => (output += d));
    child.stderr.on("data", (d) => (output += d));
    child.on("error", (e) => reject(new CabinetError(t.execFailed(cmd, e.message))));
    child.on("close", (code) =>
      code === 0
        ? resolve()
        : reject(new CabinetError(`${t.execExitCode(`${cmd} ${args.join(" ")}`, code)}\n${output.trim().slice(-2000)}`)),
    );
  });
}
