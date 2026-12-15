import { unicode } from "@clack/prompts";
import pc from "picocolors";
import { t } from "../i18n";

// Letras en estilo "ANSI Shadow"; cada una tiene 6 filas del mismo ancho.
const GLYPHS: Record<string, string[]> = {
  C: [" ██████╗", "██╔════╝", "██║     ", "██║     ", "╚██████╗", " ╚═════╝"],
  A: [" █████╗ ", "██╔══██╗", "███████║", "██╔══██║", "██║  ██║", "╚═╝  ╚═╝"],
  B: ["██████╗ ", "██╔══██╗", "██████╔╝", "██╔══██╗", "██████╔╝", "╚═════╝ "],
  I: ["██╗", "██║", "██║", "██║", "██║", "╚═╝"],
  N: ["███╗   ██╗", "████╗  ██║", "██╔██╗ ██║", "██║╚██╗██║", "██║ ╚████║", "╚═╝  ╚═══╝"],
  E: ["███████╗", "██╔════╝", "█████╗  ", "██╔══╝  ", "███████╗", "╚══════╝"],
  T: ["████████╗", "╚══██╔══╝", "   ██║   ", "   ██║   ", "   ██║   ", "   ╚═╝   "],
};

export const BANNER_LINES = GLYPHS.C!.map((_, row) =>
  [..."CABINET"].map((letter) => GLYPHS[letter]![row]).join(""),
);

// Degradado de arriba abajo con los 16 colores básicos (compatibles con cualquier terminal).
const SHADES = [pc.cyan, pc.cyan, pc.blue, pc.blue, pc.magenta, pc.magenta];

/** Cabecera de la aplicación: banner si la terminal admite Unicode y es lo bastante ancha; si no, una etiqueta. */
export function banner(version: string, columns = process.stdout.columns ?? 80): string {
  const subtitle = `${pc.dim(t.tagline)}  ${pc.dim(`v${version}`)}`;
  const width = BANNER_LINES[0]!.length;
  if (!unicode || columns < width + 2) return `${pc.bgCyan(pc.black(" cabinet "))}  ${subtitle}`;
  const art = BANNER_LINES.map((line, i) => ` ${SHADES[i]!(line)}`).join("\n");
  return `${art}\n ${subtitle}`;
}
