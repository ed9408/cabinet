import * as p from "@clack/prompts";
import pc from "picocolors";
import type { Config } from "../core/config";
import { exec } from "../core/exec";
import type { Linter } from "../core/extras";
import { checkCustomTemplates, readProjectFile } from "../core/project-file";
import { buildPlan, validateName, writePlan } from "../core/generator";
import type { Registry } from "../core/registry";
import { defaultPackageManager, detectPackageManagers, detectRuntimes } from "../core/runtime";
import { renderTree } from "../core/tree";
import {
  CabinetError,
  PACKAGE_MANAGERS,
  PROJECT_TYPES,
  TYPE_LABELS,
  type AppSelection,
  type GenerateOptions,
  type PackageManager,
  type ProjectType,
} from "../core/types";
import { t } from "../i18n";
import { version } from "../../package.json";
import { banner } from "../tui/banner";
import { askConfirm, askText, choose, isInteractive } from "../tui/prompts";

export interface NewFlags {
  type?: string;
  framework?: string;
  arch?: string;
  "web-framework"?: string;
  "web-arch"?: string;
  "api-framework"?: string;
  "api-arch"?: string;
  pm?: string;
  git?: boolean;
  "no-git"?: boolean;
  install?: boolean;
  "no-install"?: boolean;
  commit?: boolean;
  "no-commit"?: boolean;
  "dry-run"?: boolean;
  from?: string;
  rules?: boolean;
  "no-rules"?: boolean;
  "with-examples"?: boolean;
  "no-examples"?: boolean;
  lint?: string;
  tests?: boolean;
  "no-tests"?: boolean;
  yes?: boolean;
}

async function chooseApp(
  registry: Registry,
  interactive: boolean,
  type: ProjectType,
  label: string,
  flags: { framework?: string; arch?: string; prefix: string },
): Promise<AppSelection> {
  const all = registry.frameworksFor(type, { composite: !flags.prefix });
  let choices = all;

  // Los proyectos sin framework solo se sugieren si su runtime (bun/node) está instalado.
  if (all.some((f) => f.runtime)) {
    const runtimes = detectRuntimes();
    if (flags.framework) {
      const runtime = all.find((f) => f.id === flags.framework)?.runtime;
      if (runtime && !runtimes.has(runtime)) p.log.warn(t.runtimeMissing(runtime));
    } else {
      choices = registry.frameworksFor(type, { composite: !flags.prefix, runtimes });
      const hidden = [...new Set(all.flatMap((f) => (f.runtime && !runtimes.has(f.runtime) ? [f.runtime] : [])))];
      if (hidden.length && interactive) p.log.info(pc.dim(t.runtimeHidden(hidden)));
    }
  }

  const framework = await choose({
    flag: `${flags.prefix}framework`,
    given: flags.framework,
    message: `${t.askFramework} ${label}`.trim(),
    choices: choices.map((f) => ({ value: f.id, label: f.name, hint: f.description })),
    interactive,
  });
  const arch = await choose({
    flag: `${flags.prefix}arch`,
    given: flags.arch,
    message: `${t.askArch} ${label}`.trim(),
    choices: registry.archsFor(framework).map((a) => ({ value: a.id, label: a.name, hint: a.description })),
    interactive,
  });
  return { framework, arch };
}

/**
 * Gestor de paquetes: el indicado con --pm; si no, uno de los instalados, preseleccionando la preferencia
 * guardada (si está instalada) o el primero de bun → npm → pnpm.
 */
async function choosePackageManager(flags: NewFlags, interactive: boolean, config: Config): Promise<PackageManager> {
  const installed = detectPackageManagers();
  const fallback = defaultPackageManager(installed, config.pm);
  if (!flags.pm && config.pm && config.pm !== fallback) p.log.warn(t.prefPmMissing(config.pm, fallback));
  if (flags.pm) {
    const pm = await choose<PackageManager>({
      flag: "pm",
      given: flags.pm,
      message: t.askPm,
      choices: PACKAGE_MANAGERS.map((m) => ({ value: m, label: m })),
      interactive,
    });
    // Con --install el error se da después (pmMissingInstall); avisar aquí de que "se generará" sería contradictorio.
    if (!installed.has(pm) && !flags.install) p.log.warn(t.pmMissing(pm));
    return pm;
  }
  if (!interactive) return fallback;

  const missing = PACKAGE_MANAGERS.filter((m) => !installed.has(m));
  if (!installed.size) p.log.warn(t.pmNoneDetected);
  else if (missing.length) p.log.info(pc.dim(t.pmHidden(missing)));
  const available = installed.size ? PACKAGE_MANAGERS.filter((m) => installed.has(m)) : [...PACKAGE_MANAGERS];
  return choose<PackageManager>({
    flag: "pm",
    message: t.askPm,
    choices: available.map((m) => ({ value: m, label: m })),
    interactive,
    initial: fallback,
  });
}

/** "hono + hexagonal" o, en un monorepo, "react + fsd · hono + clean". */
function stackLabel(opts: GenerateOptions): string {
  const one = (s: AppSelection) => `${s.framework} + ${s.arch}`;
  return opts.web && opts.api ? `${one(opts.web)} · ${one(opts.api)}` : one(opts);
}

/** Completa las opciones con los flags y, si hay terminal, preguntando lo que falte. */
async function resolveOptions(
  registry: Registry,
  name: string | undefined,
  flags: NewFlags,
  interactive: boolean,
  config: Config,
) {
  if (name === undefined) {
    if (!interactive) throw new CabinetError(t.missingName);
    name = await askText(t.askName, t.namePlaceholder, (v) => validateName(v));
  }
  const nameError = validateName(name);
  if (nameError) throw new CabinetError(t.invalidName(name, nameError));

  let type: ProjectType;
  if (flags.framework) {
    type = registry.framework(flags.framework).type;
    if (flags.type && flags.type !== type)
      throw new CabinetError(t.frameworkTypeMismatch(flags.framework, type, flags.type));
  } else {
    type = await choose({
      flag: "type",
      given: flags.type,
      message: t.askType,
      choices: PROJECT_TYPES.map((v) => ({ value: v, label: TYPE_LABELS[v] })),
      interactive,
    });
  }

  const main = await chooseApp(registry, interactive, type, "", { framework: flags.framework, arch: flags.arch, prefix: "" });
  const opts: GenerateOptions = { name, ...main, pm: "bun" };
  if (registry.framework(main.framework).composite) {
    opts.web = await chooseApp(registry, interactive, "frontend", t.forApp("apps/web"), {
      framework: flags["web-framework"],
      arch: flags["web-arch"],
      prefix: "web-",
    });
    opts.api = await chooseApp(registry, interactive, "backend", t.forApp("apps/api"), {
      framework: flags["api-framework"],
      arch: flags["api-arch"],
      prefix: "api-",
    });
  }

  opts.pm = await choosePackageManager(flags, interactive, config);
  // Reglas de dependencias: activadas por defecto (no se pregunta); flag → preferencia → sí.
  opts.rules = flags["no-rules"] ? false : (flags.rules ?? config.rules ?? true);
  // Código de ejemplo: se pregunta (con No por defecto) si alguna arquitectura elegida lo tiene.
  const archs = [opts.arch, opts.web?.arch, opts.api?.arch].filter((a): a is string => !!a);
  if (archs.some((id) => registry.arch(id).examples)) {
    if (flags["with-examples"]) opts.examples = true;
    else if (flags["no-examples"]) opts.examples = false;
    else if (!interactive) opts.examples = config.examples ?? false;
    else opts.examples = await askConfirm(t.askExamples, config.examples ?? false);
  }

  // Extras: linter/formateador y tests. Nada marcado por defecto (salvo preferencia).
  opts.lint = await choose<Linter>({
    flag: "lint",
    given: flags.lint ?? (interactive ? undefined : (config.lint ?? "none")),
    message: t.askLint,
    choices: [
      { value: "none", label: t.lintNone },
      { value: "biome", label: t.lintBiome },
      { value: "eslint", label: t.lintEslint },
    ],
    interactive,
    initial: config.lint ?? "none",
  });
  if (flags.tests) opts.tests = true;
  else if (flags["no-tests"]) opts.tests = false;
  else if (!interactive) opts.tests = config.tests ?? false;
  else opts.tests = await askConfirm(t.askTests, config.tests ?? false);
  const pmInstalled = detectPackageManagers().has(opts.pm);
  if (flags.install && !pmInstalled) throw new CabinetError(t.pmMissingInstall(opts.pm));

  // Prioridad: flag → (con -y o sin terminal) preferencia → pregunta con la preferencia preseleccionada.
  const toggle = async (on: boolean | undefined, off: boolean | undefined, pref: boolean | undefined, message: string) => {
    if (on) return true;
    if (off || flags["dry-run"]) return false;
    if (!interactive) return pref ?? false;
    return askConfirm(message, pref ?? true);
  };
  const git = await toggle(flags.git, flags["no-git"], config.git, t.askGit);
  if (flags.commit && !git) throw new CabinetError(t.commitNeedsGit);
  // El asistente siempre pregunta por el commit inicial, pero solo si hay repositorio.
  const commit = git && (await toggle(flags.commit, flags["no-commit"], config.commit, t.askCommit));
  // Solo se ofrece instalar si el gestor elegido está disponible.
  const install = pmInstalled && (await toggle(flags.install, flags["no-install"], config.install, t.askInstall(opts.pm)));
  return { opts, git, install, commit };
}

/**
 * --from: las elecciones de un cabinet.json pasan a ser valores por defecto de los flags. Los flags
 * explícitos tienen prioridad, y lo que falte se resuelve como siempre (preferencias, preguntas…).
 */
async function applyProjectFile(registry: Registry, name: string | undefined, flags: NewFlags) {
  if (!flags.from) return { name, flags };
  const { file, warnings } = await readProjectFile(flags.from);
  for (const w of warnings) p.log.warn(w);
  checkCustomTemplates(registry, file);
  return {
    name: name ?? file.name,
    flags: {
      ...flags,
      framework: flags.framework ?? file.framework,
      arch: flags.arch ?? file.arch,
      pm: flags.pm ?? file.pm,
      "web-framework": flags["web-framework"] ?? file.web?.framework,
      "web-arch": flags["web-arch"] ?? file.web?.arch,
      "api-framework": flags["api-framework"] ?? file.api?.framework,
      "api-arch": flags["api-arch"] ?? file.api?.arch,
      lint: flags.lint ?? file.lint,
      ...(flags.tests === undefined && flags["no-tests"] === undefined && file.tests !== undefined
        ? file.tests ? { tests: true } : { "no-tests": true }
        : {}),
      ...(flags["with-examples"] === undefined && flags["no-examples"] === undefined && file.examples !== undefined
        ? file.examples ? { "with-examples": true } : { "no-examples": true }
        : {}),
      // El archivo fija las reglas salvo que se indique --rules/--no-rules.
      ...(flags.rules === undefined && flags["no-rules"] === undefined && file.rules !== undefined
        ? file.rules ? { rules: true } : { "no-rules": true }
        : {}),
    },
  };
}

export async function newCommand(registry: Registry, nameArg: string | undefined, flagsArg: NewFlags, config: Config = {}) {
  const { name, flags } = await applyProjectFile(registry, nameArg, flagsArg);
  const interactive = !flags.yes && isInteractive();
  if (interactive) {
    console.log(`\n${banner(version)}\n`);
    p.intro(pc.cyan(t.newProject));
  }

  const { opts, git, install, commit } = await resolveOptions(registry, name, flags, interactive, config);
  const plan = buildPlan(registry, opts);
  const tree = renderTree(plan);

  if (flags["dry-run"]) {
    console.log(tree);
    console.log(pc.dim(`\n${t.dryRunSummary(plan.files.length, plan.dirs.length)}`));
    return;
  }
  if (interactive) {
    p.note(tree, t.structure);
    if (!(await askConfirm(t.askCreate(plan.name)))) {
      p.cancel(t.cancelled);
      return;
    }
  }

  const s = interactive ? p.spinner() : undefined;
  const step = async (msg: string, fn: () => Promise<unknown>) => {
    s ? s.start(msg) : console.log(msg);
    try {
      await fn();
      s?.stop(msg);
    } catch (e) {
      s?.error(msg);
      throw e;
    }
  };

  let target = "";
  await step(t.generating, async () => {
    target = await writePlan(plan, process.cwd());
  });
  if (git) await step(t.initGit, () => exec("git", ["init"], target));
  if (install) await step(t.installing(opts.pm), () => exec(opts.pm, ["install"], target));
  // Con el linter instalado, se aplica su formato para que el proyecto lo cumpla desde el principio
  // (antes del commit inicial, para que entre en él).
  if (install && opts.lint && opts.lint !== "none")
    await step(t.formatting, () => exec(opts.pm, ["run", "format"], target));
  // Después de instalar, para que el lockfile entre en el commit. Si falla no se aborta: el proyecto ya existe.
  if (commit) {
    try {
      await step(t.committing, async () => {
        await exec("git", ["add", "-A"], target);
        await exec("git", ["commit", "-m", t.commitMessage(stackLabel(opts))], target);
      });
    } catch (e) {
      const msg = (e as Error).message;
      const reason = /tell me who you are|user\.(name|email)|empty ident|no email|no name/i.test(msg) ? t.commitNoIdentity : msg;
      p.log.warn(t.commitSkipped(reason, plan.name));
    }
  }

  const next = [`cd ${plan.name}`, ...(install ? [] : [`${opts.pm} install`]), `${opts.pm} run dev`].join("\n");
  if (interactive) {
    p.note(next, t.nextSteps);
    p.outro(t.created(pc.cyan(plan.name)));
  } else {
    console.log(`${t.createdAt(target)}\n\n${next}`);
  }
}
