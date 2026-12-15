// Cada script pide las sugerencias a `cabinet __complete <palabras…> @<actual>` (ver complete.ts), así que
// no contiene listas fijas: siempre refleja el catálogo instalado y las plantillas del usuario.
// Están en archivos propios (importados como texto e incluidos en el ejecutable) para poder
// comprobarlos con cada shell.
import bash from "../completions/cabinet.bash" with { type: "text" };
import fish from "../completions/cabinet.fish" with { type: "text" };
import powershell from "../completions/cabinet.ps1" with { type: "text" };
import zsh from "../completions/cabinet.zsh" with { type: "text" };
import type { Shell } from "./complete";

export const completionScripts: Record<Shell, string> = { bash, zsh, fish, powershell };
