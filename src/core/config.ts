import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { t } from "../i18n";
import { json } from "./render";
import { CabinetError, PACKAGE_MANAGERS, type PackageManager } from "./types";

/** Carpeta de datos de cabinet (preferencias y plantillas). */
export const cabinetHome = () => process.env.CABINET_HOME ?? join(homedir(), ".cabinet");
export const configPath = () => join(cabinetHome(), "config.json");

export interface Config {
  pm?: PackageManager;
  git?: boolean;
  install?: boolean;
  commit?: boolean;
  lang?: "es" | "en";
  updates?: boolean;
  rules?: boolean;
  examples?: boolean;
  lint?: "none" | "biome" | "eslint";
  tests?: boolean;
}
export type ConfigKey = keyof Config;

/** Valores admitidos por cada clave (en el orden en que se muestran). */
export const CONFIG_VALUES: Record<ConfigKey, readonly string[]> = {
  pm: PACKAGE_MANAGERS,
  git: ["true", "false"],
  install: ["true", "false"],
  commit: ["true", "false"],
  lang: ["es", "en"],
  updates: ["true", "false"],
  rules: ["true", "false"],
  examples: ["true", "false"],
  lint: ["none", "biome", "eslint"],
  tests: ["true", "false"],
};
export const CONFIG_KEYS = Object.keys(CONFIG_VALUES) as ConfigKey[];

export const isConfigKey = (key: string): key is ConfigKey => key in CONFIG_VALUES;

/** Convierte el texto de `cabinet config set` al valor tipado; lanza CabinetError si no es válido. */
export function parseConfigValue(key: string, raw: string): Config[ConfigKey] {
  if (!isConfigKey(key)) throw new CabinetError(t.configUnknownKey(key, CONFIG_KEYS));
  const valid = CONFIG_VALUES[key];
  if (!valid.includes(raw)) throw new CabinetError(t.configInvalidValue(key, raw, [...valid]));
  return CONFIG_VALUES[key][0] === "true" ? raw === "true" : (raw as Config[ConfigKey]);
}

/** Lee la configuración. Las claves desconocidas o inválidas se descartan y se informan en `warnings`. */
export function loadConfig(path = configPath()): { config: Config; warnings: string[] } {
  let raw: string;
  try {
    raw = readFileSync(path, "utf8");
  } catch {
    return { config: {}, warnings: [] }; // sin archivo: sin preferencias
  }
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    return { config: {}, warnings: [t.configCorrupt(path, (e as Error).message)] };
  }
  if (!data || typeof data !== "object" || Array.isArray(data))
    return { config: {}, warnings: [t.configCorrupt(path, "{}")] };

  const config: Config = {};
  const warnings: string[] = [];
  for (const [key, value] of Object.entries(data)) {
    try {
      const parsed = parseConfigValue(key, String(value));
      (config as Record<string, unknown>)[key] = parsed;
    } catch (e) {
      warnings.push(`${path}: ${(e as Error).message}`);
    }
  }
  return { config, warnings };
}

export function saveConfig(config: Config, path = configPath()) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, json(config));
}
