import * as p from "@clack/prompts";
import { spawnSync } from "node:child_process";
import pc from "picocolors";
import { version } from "../../package.json";
import { needsShell } from "../core/exec";
import { detectInstall } from "../core/install";
import { CabinetError } from "../core/types";
import { fetchLatestVersion, isNewer, replaceBinary, upgradeStrategy, writeCache, type Strategy } from "../core/update";
import { t } from "../i18n";
import { askConfirm, isInteractive } from "../tui/prompts";

/** Cómo se actualizaría, en una línea (para --check y para la confirmación). */
function describeStrategy(s: Strategy): string {
  switch (s.kind) {
    case "command":
      return s.command.join(" ");
    case "binary":
      return "cabinet upgrade";
    case "ephemeral":
      return t.upgradeEphemeral;
    case "source":
      return t.upgradeSource;
    case "unsupported":
      return t.upgradeUnsupported(s.platform);
  }
}

export async function upgradeCommand(flags: { check?: boolean; yes?: boolean }) {
  const interactive = !flags.yes && isInteractive();
  const install = detectInstall();
  const strategy = upgradeStrategy(install, process.platform, process.arch);

  const latest = await fetchLatestVersion();
  if (!latest) throw new CabinetError(t.upgradeOffline);
  writeCache(latest); // la consulta también sirve para el aviso diario

  if (!isNewer(latest, version)) return console.log(`${pc.green("✔")} ${t.upgradeUpToDate(version)}`);

  console.log(`${pc.cyan("↑")} ${t.upgradeAvailable(version, latest)}`);
  console.log(pc.dim(`  ${t.doctor.install[install.method]} · ${install.path}`));
  if (flags.check) return console.log(t.upgradeHow(describeStrategy(strategy)));

  // Casos sin nada que ejecutar: se explica qué hacer.
  if (strategy.kind === "ephemeral" || strategy.kind === "source" || strategy.kind === "unsupported")
    return console.log(describeStrategy(strategy));

  if (interactive && !(await askConfirm(t.upgradeConfirm(latest)))) return p.cancel(t.cancelled);

  if (strategy.kind === "command") {
    const cmd = strategy.command.join(" ");
    console.log(pc.dim(t.upgradeRunning(cmd)));
    // stdio heredado: el usuario ve la salida de brew/npm (y puede responder si piden algo).
    const r = spawnSync(strategy.command[0]!, strategy.command.slice(1), {
      stdio: "inherit",
      shell: needsShell(strategy.command[0]!),
    });
    if (r.status !== 0) throw new CabinetError(t.upgradeCommandFailed(cmd));
  } else {
    const s = interactive ? p.spinner() : undefined;
    const label = t.upgradeDownloading(strategy.asset);
    s ? s.start(label) : console.log(label);
    try {
      await replaceBinary(install.path, strategy.asset, latest, (bytes, total) => {
        const mb = (n: number) => (n / 1048576).toFixed(1);
        s?.message(`${label} · ${mb(bytes)}${total ? ` / ${mb(total)}` : ""} MB`);
      });
      s?.stop(label);
    } catch (e) {
      s?.error(label);
      throw e;
    }
  }
  console.log(`${pc.green("✔")} ${t.upgradeDone(latest)}`);
}
