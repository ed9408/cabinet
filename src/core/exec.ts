import { spawn } from "node:child_process";
import { t } from "../i18n";
import { CabinetError } from "./types";

/** Ejecuta un comando capturando su salida; lanza CabinetError con stderr si falla. */
export function exec(cmd: string, args: string[], cwd: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, stdio: ["ignore", "pipe", "pipe"], shell: process.platform === "win32" });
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
