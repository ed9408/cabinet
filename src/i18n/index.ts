import { en } from "./en";
import { es } from "./es";

export type Lang = "es" | "en";
/** Texto traducible: una cadena fija o una variante por idioma. */
export type Text = string | { es: string; en: string };
export type Messages = typeof es;

/**
 * Idioma de la aplicación: español si el sistema usa cualquier variante de español, inglés en otro caso.
 * Orden: CABINET_LANG → LC_ALL → LC_MESSAGES → LANG → locale del sistema (Intl; necesario en Windows).
 */
export function detectLang(
  env: Record<string, string | undefined> = process.env,
  systemLocale: string = Intl.DateTimeFormat().resolvedOptions().locale,
): Lang {
  const locale =
    [env.CABINET_LANG, env.LC_ALL, env.LC_MESSAGES, env.LANG].find((v) => v && !/^(C|POSIX)([.@]|$)/i.test(v)) ??
    systemLocale;
  return /^es([-_.@]|$)/i.test(locale) ? "es" : "en";
}

export let lang: Lang = detectLang();
/** Mensajes del idioma activo. */
export let t: Messages = lang === "es" ? es : en;

export function setLang(value: Lang) {
  lang = value;
  t = value === "es" ? es : en;
}

export const tr = (text: Text): string => (typeof text === "string" ? text : text[lang]);
