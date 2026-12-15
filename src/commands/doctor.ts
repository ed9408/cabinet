import { spawnSync } from "node:child_process";
import pc from "picocolors";
import { version } from "../../package.json";
import { configPath, type Config } from "../core/config";
import { detectInstall, type InstallInfo } from "../core/install";
import type { Registry } from "../core/registry";
import { compareVersions, toolVersion, type Tool } from "../core/runtime";
import { PACKAGE_MANAGERS } from "../core/types";
import { templatesDir } from "../core/user-templates";
import { lang, t, type Lang } from "../i18n";

/** Mínimo de Node para los proyectos `node` sin framework (type stripping nativo). */
const NODE_MIN = "22.18";

export interface DoctorFacts {
  version: string;
  platform: string;
  install: InstallInfo;
  lang: Lang;
  langSource: "env" | "config" | "system";
  locale: string;
  tools: Partial<Record<Tool, string>>;
  gitUser: { name?: string; email?: string };
  config: Config;
  configPath: string;
  configWarnings: string[];
  templates: number;
  templatesDir: string;
  templateWarnings: string[];
}

export type Level = "ok" | "warn" | "info";
export interface Section {
  title: string;
  checks: { level: Level; text: string }[];
}

/** Evalúa los datos recogidos. Pura: no consulta el sistema, para poder probarla. */
export function doctorReport(f: DoctorFacts): Section[] {
  const d = t.doctor;
  const ok = (text: string) => ({ level: "ok" as const, text });
  const warn = (text: string) => ({ level: "warn" as const, text });
  const info = (text: string) => ({ level: "info" as const, text });
  const tool = (name: Tool) => (f.tools[name] ? ok(`${name} ${f.tools[name]}`) : info(d.missing(name)));

  const runtimes = [
    f.tools.bun ? tool("bun") : warn(d.noBun),
    !f.tools.node
      ? warn(d.noNode)
      : compareVersions(f.tools.node, NODE_MIN) < 0
        ? warn(d.nodeTooOld(f.tools.node))
        : tool("node"),
  ];

  const installedPms = PACKAGE_MANAGERS.filter((m) => f.tools[m]);
  const pms: Section["checks"] = installedPms.length ? PACKAGE_MANAGERS.map(tool) : [warn(d.noPm)];
  if (f.config.pm && !f.tools[f.config.pm]) pms.push(warn(d.prefPmMissing(f.config.pm)));

  const git = f.tools.git
    ? [
        tool("git"),
        f.gitUser.name && f.gitUser.email ? ok(d.identity(f.gitUser.name)) : warn(d.noIdentity),
      ]
    : [warn(d.noGit)];

  const prefEntries = Object.entries(f.config).map(([k, v]) => `${k}=${v}`);
  const prefs = [
    prefEntries.length ? ok(d.prefs(prefEntries.join(", "), f.configPath)) : info(d.noPrefs(f.configPath)),
    ...f.configWarnings.map(warn),
  ];

  const source =
    f.langSource === "system" ? d.langSources.system(f.locale) : d.langSources[f.langSource];

  return [
    {
      title: d.sections.cabinet,
      checks: [ok(`cabinet ${f.version} · ${f.platform}`), info(`${d.install[f.install.method]} · ${f.install.path}`)],
    },
    { title: d.sections.language, checks: [ok(d.lang(f.lang, source))] },
    { title: d.sections.runtimes, checks: runtimes },
    { title: d.sections.pms, checks: pms },
    { title: d.sections.git, checks: git },
    { title: d.sections.prefs, checks: prefs },
    {
      title: d.sections.templates,
      checks: [info(d.templates(f.templates, f.templatesDir)), ...f.templateWarnings.map(warn)],
    },
  ];
}

const gitConfig = (key: string) => {
  try {
    const r = spawnSync("git", ["config", "--get", key], { encoding: "utf8", timeout: 5000 });
    return r.status === 0 ? r.stdout.trim() || undefined : undefined;
  } catch {
    return undefined;
  }
};

function collectFacts(
  registry: Registry,
  config: Config,
  configWarnings: string[],
  templateWarnings: string[],
): DoctorFacts {
  const env = process.env;
  const locale = env.LC_ALL || env.LC_MESSAGES || env.LANG || Intl.DateTimeFormat().resolvedOptions().locale;
  const tools: Partial<Record<Tool, string>> = {};
  for (const name of ["bun", "node", "npm", "pnpm", "git"] as const) tools[name] = toolVersion(name);
  return {
    version,
    platform: `${process.platform}-${process.arch}`,
    install: detectInstall(),
    lang,
    langSource: env.CABINET_LANG ? "env" : config.lang ? "config" : "system",
    locale,
    tools,
    gitUser: tools.git ? { name: gitConfig("user.name"), email: gitConfig("user.email") } : {},
    config,
    configPath: configPath(),
    configWarnings,
    templates: registry.architectures.filter((a) => a.source !== "builtin").length,
    templatesDir: templatesDir(),
    templateWarnings,
  };
}

const ICONS: Record<Level, string> = { ok: pc.green("✔"), warn: pc.yellow("▲"), info: pc.blue("ℹ") };

export function doctorCommand(
  registry: Registry,
  config: Config,
  configWarnings: string[],
  templateWarnings: string[],
) {
  const sections = doctorReport(collectFacts(registry, config, configWarnings, templateWarnings));
  const lines = [pc.bold(t.doctor.title), ""];
  for (const s of sections) {
    lines.push(pc.bold(s.title));
    for (const c of s.checks) lines.push(`  ${ICONS[c.level]} ${c.text.replace(/\n/g, "\n    ")}`);
    lines.push("");
  }
  const warnings = sections.flatMap((s) => s.checks).filter((c) => c.level === "warn").length;
  lines.push(warnings ? pc.yellow(t.doctor.summary(warnings)) : pc.green(t.doctor.ok));
  console.log(lines.join("\n"));
}
