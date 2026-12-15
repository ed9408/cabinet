import * as p from "@clack/prompts";
import { CabinetError } from "../core/types";
import { t, tr, type Text } from "../i18n";

export const isInteractive = () => Boolean(process.stdin.isTTY && process.stdout.isTTY);

function guard<T>(value: T): Exclude<T, symbol> {
  if (p.isCancel(value)) {
    p.cancel(t.cancelled);
    process.exit(0);
  }
  return value as Exclude<T, symbol>;
}

export interface Choice<T extends string> {
  value: T;
  label: Text;
  hint?: Text;
}

const firstSentence = (text: string) => text.split(/(?<=\.)\s/)[0] ?? text;

/**
 * Resuelve un valor: usa el dado por flag (validado), lo pregunta si hay terminal interactiva
 * o falla indicando las opciones válidas.
 */
export async function choose<T extends string>(opts: {
  flag: string;
  given?: string;
  message: string;
  choices: Choice<T>[];
  interactive: boolean;
  /** Opción preseleccionada en el asistente. */
  initial?: T;
}): Promise<T> {
  const valid = opts.choices.map((c) => c.value);
  if (opts.given !== undefined) {
    if (!valid.includes(opts.given as T)) throw new CabinetError(t.invalidFlagValue(opts.flag, opts.given, valid));
    return opts.given as T;
  }
  if (opts.choices.length === 1) return opts.choices[0]!.value;
  if (!opts.interactive) throw new CabinetError(t.missingFlag(opts.flag, valid));
  const options = opts.choices.map((c) => ({
    value: c.value,
    label: tr(c.label),
    hint: c.hint && firstSentence(tr(c.hint)),
  }));
  return guard(
    await p.select({ message: opts.message, options: options as never, initialValue: opts.initial as never }),
  ) as T;
}

export async function askText(message: string, placeholder: string, validate: (v: string) => string | undefined) {
  return guard(await p.text({ message, placeholder, validate: (v) => validate(v ?? "") }));
}

export async function askConfirm(message: string, initialValue = true) {
  return guard(await p.confirm({ message, initialValue, active: t.yes, inactive: t.no }));
}

/** Selector simple (sin flags): para menús como el editor de preferencias. */
export async function askSelect<T extends string>(
  message: string,
  options: { value: T; label: string; hint?: string }[],
  initialValue?: T,
): Promise<T> {
  return guard(await p.select({ message, options: options as never, initialValue: initialValue as never })) as T;
}
