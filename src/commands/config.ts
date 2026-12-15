import * as p from "@clack/prompts";
import pc from "picocolors";
import {
  CONFIG_KEYS,
  CONFIG_VALUES,
  configPath,
  isConfigKey,
  parseConfigValue,
  saveConfig,
  type Config,
  type ConfigKey,
} from "../core/config";
import { CabinetError } from "../core/types";
import { setLang, t, type Lang } from "../i18n";
import { askSelect, isInteractive } from "../tui/prompts";

const show = (value: Config[ConfigKey]) => (value === undefined ? undefined : String(value));

function describe(config: Config): string {
  const rows = CONFIG_KEYS.map((key) => {
    const value = show(config[key]);
    const shown = value ? pc.cyan(value) : pc.dim(`${t.configUnsetLabel} → ${t.configDefaults[key]}`);
    return `  ${pc.bold(key.padEnd(8))} ${shown}\n  ${" ".repeat(8)} ${pc.dim(t.configDescriptions[key])}`;
  });
  return `${t.configFile}: ${configPath()}\n\n${rows.join("\n")}`;
}

function setValue(config: Config, key: ConfigKey, raw: string | undefined) {
  if (raw === undefined) delete config[key];
  else (config as Record<string, unknown>)[key] = parseConfigValue(key, raw);
  saveConfig(config);
  // El idioma se aplica en el acto para que la confirmación ya salga en el idioma elegido.
  if (key === "lang" && raw) setLang(raw as Lang);
}

function requireKey(key: string | undefined): ConfigKey {
  if (!key) throw new CabinetError(t.configUsage);
  if (!isConfigKey(key)) throw new CabinetError(t.configUnknownKey(key, CONFIG_KEYS));
  return key;
}

/** Editor interactivo: elegir preferencia → elegir valor, hasta "Salir". Cada cambio se guarda al momento. */
async function interactiveEditor(config: Config) {
  p.intro(pc.cyan(t.configTitle));
  p.log.message(pc.dim(`${t.configFile}: ${configPath()}`));
  for (;;) {
    const key = await askSelect<ConfigKey | "__exit">(t.configMenu, [
      ...CONFIG_KEYS.map((k) => ({
        value: k,
        label: `${k} = ${show(config[k]) ?? pc.dim(t.configUnsetLabel)}`,
        hint: t.configDescriptions[k],
      })),
      { value: "__exit", label: t.configExit },
    ]);
    if (key === "__exit") break;

    const isBool = key === "git" || key === "install";
    const choice = await askSelect<string>(
      t.configAskValue(key),
      [
        ...CONFIG_VALUES[key].map((v) => ({ value: v, label: isBool ? `${v === "true" ? t.yes : t.no} (${v})` : v })),
        { value: "__unset", label: t.configNoPreference, hint: t.configDefaults[key] },
      ],
      show(config[key]) ?? "__unset",
    );
    const raw = choice === "__unset" ? undefined : choice;
    setValue(config, key, raw);
    p.log.success(raw === undefined ? t.configRemoved(key) : t.configSaved(key, raw));
  }
  p.outro(pc.dim(configPath()));
}

/** `config` llega ya leído (y sus avisos mostrados) desde cli.ts; aquí se modifica y se guarda. */
export async function configCommand(args: string[], config: Config) {
  const [sub, key, value] = args;

  switch (sub) {
    case undefined:
      if (isInteractive()) return interactiveEditor(config);
      return console.log(describe(config));
    case "list":
      return console.log(describe(config));
    case "path":
      return console.log(configPath());
    case "get": {
      // Pensado para scripts: imprime solo el valor, o nada si no está definido.
      const v = show(config[requireKey(key)]);
      if (v !== undefined) console.log(v);
      return;
    }
    case "set": {
      const k = requireKey(key);
      if (value === undefined) throw new CabinetError(t.configUsage);
      setValue(config, k, value);
      return console.log(`${pc.green("✔")} ${t.configSaved(k, value)}`);
    }
    case "unset": {
      const k = requireKey(key);
      setValue(config, k, undefined);
      return console.log(`${pc.green("✔")} ${t.configRemoved(k)}`);
    }
    default:
      throw new CabinetError(t.configUsage);
  }
}
