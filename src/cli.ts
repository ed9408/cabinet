#!/usr/bin/env node
import * as p from "@clack/prompts";
import { parseArgs } from "node:util";
import pc from "picocolors";
import { version } from "../package.json";
import { addCommand } from "./commands/add";
import { configCommand } from "./commands/config";
import { doctorCommand } from "./commands/doctor";
import { upgradeCommand } from "./commands/upgrade";
import { listCommand } from "./commands/list";
import { newCommand } from "./commands/new";
import { templatesCommand } from "./commands/templates";
import { completeCommand, SHELLS, type Shell } from "./core/complete";
import { completionScripts } from "./core/completion-scripts";
import { loadConfig } from "./core/config";
import { detectInstall } from "./core/install";
import { checkForUpdate, cleanupOldBinary, shouldCheckForUpdates } from "./core/update";
import { CabinetError } from "./core/types";
import { setLang, t } from "./i18n";
import { createRegistry } from "./core/user-templates";
import { banner } from "./tui/banner";

const help = () => `\n${banner(version)}\n${t.help((text) => pc.bold(text))}`;

async function main() {
  // Preferencias antes que nada: el idioma guardado debe aplicarse también a la ayuda y a los errores.
  // Orden de prioridad del idioma: CABINET_LANG → preferencia `lang` → idioma del sistema.
  const { config, warnings: configWarnings } = loadConfig();
  if (config.lang && !process.env.CABINET_LANG) setLang(config.lang);

  // Llamado por los scripts de autocompletado en cada Tab: antes de parseArgs, porque sus argumentos
  // son la línea que se está escribiendo (con flags como --framework que parseArgs intentaría interpretar).
  if (process.argv[2] === "__complete") {
    const { registry } = await createRegistry();
    const out = completeCommand(registry, process.argv.slice(3));
    if (out) console.log(out);
    return;
  }

  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      type: { type: "string", short: "t" },
      framework: { type: "string", short: "f" },
      arch: { type: "string", short: "a" },
      "web-framework": { type: "string" },
      "web-arch": { type: "string" },
      "api-framework": { type: "string" },
      "api-arch": { type: "string" },
      pm: { type: "string" },
      git: { type: "boolean" },
      "no-git": { type: "boolean" },
      install: { type: "boolean" },
      "no-install": { type: "boolean" },
      commit: { type: "boolean" },
      "no-commit": { type: "boolean" },
      "dry-run": { type: "boolean" },
      from: { type: "string" },
      rules: { type: "boolean" },
      "with-examples": { type: "boolean" },
      lint: { type: "string" },
      tests: { type: "boolean" },
      "no-tests": { type: "boolean" },
      "no-examples": { type: "boolean" },
      "no-rules": { type: "boolean" },
      yes: { type: "boolean", short: "y" },
      check: { type: "boolean" },
      app: { type: "string" },
      name: { type: "string" },
      ref: { type: "string" },
      kind: { type: "string" },
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
    },
  });
  const [command, ...args] = positionals;

  if (values.version) return console.log(version);
  if (values.help || command === "help") return console.log(help());

  // Windows: borra el ejecutable anterior que dejó un `cabinet upgrade` (ya no está en uso).
  if (process.platform === "win32") cleanupOldBinary(detectInstall().path);

  // El aviso de nueva versión se consulta en paralelo al comando y se muestra al terminar.
  const update = shouldCheckForUpdates({
    command,
    interactive: Boolean(process.stdout.isTTY),
    env: process.env,
    updates: config.updates,
  })
    ? checkForUpdate(version)
    : Promise.resolve(undefined);

  await run(command, args, values, config, configWarnings);

  const latest = await update;
  if (latest) console.log(`\n${pc.yellow("↑")} ${pc.yellow(t.updateAvailable(version, latest))}`);
}

async function run(
  command: string | undefined,
  args: string[],
  values: Parameters<typeof newCommand>[2] & { check?: boolean; yes?: boolean; app?: string; name?: string; ref?: string; kind?: string },
  config: ReturnType<typeof loadConfig>["config"],
  configWarnings: string[],
) {
  const { registry, warnings } = await createRegistry();
  // doctor muestra los avisos dentro de su informe; el resto de comandos, al empezar.
  if (command === "doctor") return doctorCommand(registry, config, configWarnings, warnings);
  for (const w of [...configWarnings, ...warnings]) p.log.warn(w);

  switch (command) {
    case undefined:
    case "new":
    case "create":
      return newCommand(registry, args[0], values, config);
    case "add":
      return addCommand(registry, args, values);
    case "list":
    case "ls":
      return listCommand(registry, args[0], values);
    case "templates":
      return templatesCommand(registry, args, values);
    case "config":
      return configCommand(args, config);
    case "upgrade":
      return upgradeCommand(values);
    case "completion": {
      const shell = args[0];
      if (!shell || !SHELLS.includes(shell as Shell)) throw new CabinetError(t.completionUsage([...SHELLS]));
      return process.stdout.write(completionScripts[shell as Shell]);
    }
    default:
      throw new CabinetError(t.unknownCommand(command));
  }
}

main().catch((e: unknown) => {
  const known = e instanceof CabinetError || (e as { code?: string })?.code?.startsWith("ERR_PARSE_ARGS");
  console.error(pc.red(`✖ ${known ? (e as Error).message : String((e as Error)?.stack ?? e)}`));
  if (known) console.error(pc.dim(t.helpHint));
  process.exit(1);
});
