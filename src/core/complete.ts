import { tr } from "../i18n";
import { CONFIG_KEYS, CONFIG_VALUES, isConfigKey } from "./config";
import type { Registry } from "./registry";
import { PACKAGE_MANAGERS, PROJECT_TYPES, type ProjectType } from "./types";

export const SHELLS = ["bash", "zsh", "fish", "powershell"] as const;
export type Shell = (typeof SHELLS)[number];

export const COMMANDS = ["new", "list", "templates", "config", "doctor", "completion", "help"] as const;

/** Respuesta especial: el shell debe completar rutas de archivo (p. ej. `templates validate <archivo>`). */
export const FILES = ":files";

/** Una sugerencia; la descripción la muestran zsh, fish y PowerShell. */
export interface Candidate {
  value: string;
  description?: string;
}

const NEW_FLAGS = [
  "--type", "--framework", "--arch", "--web-framework", "--web-arch", "--api-framework", "--api-arch",
  "--pm", "--git", "--no-git", "--commit", "--no-commit", "--install", "--no-install", "--rules", "--no-rules", "--with-examples", "--no-examples", "--lint", "--tests", "--no-tests", "--from", "--dry-run", "--yes",
  "--help",
];
const SHORT: Record<string, string> = { "-t": "--type", "-f": "--framework", "-a": "--arch", "-y": "--yes" };

/** Valor de una opción ya escrita (`--framework hono` → "hono"). */
function optionValue(words: string[], flag: string): string | undefined {
  for (let i = 0; i < words.length - 1; i++) if ((SHORT[words[i]!] ?? words[i]) === flag) return words[i + 1];
}

/**
 * Sugerencias para la palabra en curso. `words` son las palabras ya escritas tras `cabinet`
 * (sin la actual) y `current` es lo que se está escribiendo.
 */
export function complete(registry: Registry, words: string[], current: string): Candidate[] | typeof FILES {
  const [command, ...rest] = words;
  const prev = SHORT[words.at(-1) ?? ""] ?? words.at(-1);
  const fw = (ids: { id: string; name: Parameters<typeof tr>[0] }[]) =>
    ids.map((f) => ({ value: f.id, description: tr(f.name) }));
  const archsOf = (frameworkId: string | undefined, type?: ProjectType) => {
    const list =
      frameworkId && registry.frameworks.some((f) => f.id === frameworkId)
        ? registry.archsFor(frameworkId)
        : registry.architectures.filter((a) => !type || a.appliesTo.includes(type));
    return list.map((a) => ({ value: a.id, description: tr(a.name) }));
  };
  const plain = (values: readonly string[]) => values.map((value) => ({ value }));

  let candidates: Candidate[] | typeof FILES = [];
  if (command === undefined) {
    candidates = current.startsWith("-") ? plain(["--help", "--version"]) : plain(COMMANDS);
  } else if (command === "new" || command === "create") {
    const type = optionValue(rest, "--type") as ProjectType | undefined;
    if (prev === "--type") candidates = plain(PROJECT_TYPES);
    else if (prev === "--framework")
      candidates = fw(registry.frameworks.filter((f) => !type || f.type === type));
    else if (prev === "--arch") candidates = archsOf(optionValue(rest, "--framework"), type);
    else if (prev === "--web-framework") candidates = fw(registry.frameworksFor("frontend", { composite: false }));
    else if (prev === "--api-framework") candidates = fw(registry.frameworksFor("backend", { composite: false }));
    else if (prev === "--web-arch") candidates = archsOf(optionValue(rest, "--web-framework"), "frontend");
    else if (prev === "--api-arch") candidates = archsOf(optionValue(rest, "--api-framework"), "backend");
    else if (prev === "--pm") candidates = plain(PACKAGE_MANAGERS);
    else if (prev === "--from") candidates = FILES;
    else if (prev === "--lint") candidates = plain(["none", "biome", "eslint"]);
    else if (current.startsWith("-")) {
      const used = new Set(rest.map((w) => SHORT[w] ?? w));
      candidates = plain(NEW_FLAGS.filter((f) => !used.has(f)));
    }
    // Si no, se está escribiendo el nombre del proyecto: sin sugerencias.
  } else if (command === "list" || command === "ls") {
    if (prev === "--type") candidates = plain(PROJECT_TYPES);
    else if (prev === "--framework") candidates = fw(registry.frameworks);
    else if (current.startsWith("-")) candidates = plain(["--type", "--framework"]);
    else if (!rest.some((w) => !w.startsWith("-"))) candidates = plain(["frameworks", "archs"]);
  } else if (command === "templates") {
    if (rest.length === 0) candidates = plain(["list", "path", "init", "validate"]);
    else if (rest[0] === "validate" && rest.length === 1) candidates = FILES;
  } else if (command === "config") {
    if (rest.length === 0) candidates = plain(["list", "get", "set", "unset", "path"]);
    else if (["get", "set", "unset"].includes(rest[0]!) && rest.length === 1) candidates = plain(CONFIG_KEYS);
    else if (rest[0] === "set" && rest.length === 2 && isConfigKey(rest[1]!))
      candidates = plain(CONFIG_VALUES[rest[1]!]);
  } else if (command === "completion") {
    if (rest.length === 0) candidates = plain(SHELLS);
  }

  return candidates === FILES ? FILES : candidates.filter((c) => c.value.startsWith(current));
}

/**
 * Punto de entrada de `cabinet __complete <palabras…> @<actual>`. La palabra actual llega con el prefijo
 * "@" porque PowerShell 5 descarta los argumentos vacíos al llamar a un ejecutable.
 */
export function completeCommand(registry: Registry, args: string[]): string {
  const last = args.at(-1) ?? "@";
  const current = last.startsWith("@") ? last.slice(1) : last;
  const result = complete(registry, args.slice(0, -1), current);
  if (result === FILES) return FILES;
  return result.map((c) => (c.description ? `${c.value}\t${c.description}` : c.value)).join("\n");
}
