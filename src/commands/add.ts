import * as p from "@clack/prompts";
import { basename } from "node:path";
import pc from "picocolors";
import {
  availableElements,
  buildAddPlan,
  checkApp,
  currentApp,
  describeElements,
  findProject,
  projectTargets,
  resolveElement,
  validateElementName,
  writeAddPlan,
  type ElementChoice,
} from "../core/add";
import { RULES_SCRIPT } from "../core/dependency-rules";
import type { Registry } from "../core/registry";
import { renderTree } from "../core/tree";
import { CabinetError } from "../core/types";
import { t, tr } from "../i18n";
import { askText, choose, isInteractive } from "../tui/prompts";

export interface AddFlags {
  app?: string;
  "dry-run"?: boolean;
  yes?: boolean;
}

export async function addCommand(registry: Registry, args: string[], flags: AddFlags, cwd = process.cwd()) {
  const [elementArg, nameArg, ...extra] = args;
  if (extra.length) throw new CabinetError(t.addUsage);
  const project = await findProject(cwd);
  for (const w of project.warnings) p.log.warn(w);
  const targets = projectTargets(registry, project.file);
  const interactive = !flags.yes && isInteractive();

  checkApp(targets, flags.app);
  const all = availableElements(targets, flags.app);
  if (!all.length) {
    const arch = tr(targets[0]!.arch.name);
    throw new CabinetError(t.addNoElements(arch));
  }

  // Elemento: el indicado (resolviendo en qué app) o, en el asistente, elegido de la lista.
  let choice: ElementChoice;
  const key = (c: ElementChoice) => `${c.target.app ?? ""}:${c.element.id}`;
  const pick = async (choices: ElementChoice[], given?: string) => {
    const labels = describeElements(choices);
    const value = await choose({
      flag: "--app",
      given,
      message: t.addAskElement,
      interactive,
      choices: choices.map((c, i) => ({ value: key(c), label: labels[i]!, hint: c.element.description })),
    });
    return choices.find((c) => key(c) === value)!;
  };
  if (elementArg) {
    const matches = resolveElement(targets, elementArg, { app: flags.app, cwdApp: currentApp(project.root, cwd) });
    if (matches.length > 1 && !interactive)
      throw new CabinetError(t.addAmbiguous(elementArg, matches.map((c) => c.target.app!)));
    choice = matches.length === 1 ? matches[0]! : await pick(matches);
  } else {
    if (!interactive) throw new CabinetError(t.addMissingElement(describeElements(all)));
    choice = await pick(all);
  }

  let name = nameArg;
  if (!name) {
    if (!interactive) throw new CabinetError(t.addMissingName(choice.element.id));
    name = await askText(t.addAskName(choice.element.id), choice.element.segments === 2 ? "users/delete-user" : "payments", (v) =>
      validateElementName(v, choice.element, choice.target.fw.id),
    );
  }

  const plan = buildAddPlan(choice, name, project.file, project.root);
  const tree = renderTree({ name: basename(project.root), dirs: plan.dirs, files: plan.files });
  if (flags["dry-run"]) {
    console.log(tree);
    if (plan.nest) console.log(pc.dim(t.addNestWillRegister(plan.nest.className, plan.nest.file)));
    console.log(pc.dim(`\n${t.addDryRunSummary(plan.files.length)}`));
    return;
  }

  const result = await writeAddPlan(plan, project.root);
  const lines = [plan.path ? t.addCreated(choice.element.id, name, plan.path) : t.addCreatedIn(choice.element.id, name), tree];
  if (plan.nest)
    lines.push(
      result.nestRegistered
        ? t.addNestRegistered(plan.nest.className, plan.nest.file)
        : pc.yellow(t.addNestManual(plan.nest.className, plan.nest.file, plan.nest.importLine)),
    );
  const pm = project.file.pm ?? "npm";
  const next: string[] = [];
  if (project.file.rules !== false) next.push(`${pm} run ${RULES_SCRIPT}`);
  if (project.file.lint && project.file.lint !== "none") next.push(`${pm} run format`);
  if (next.length) lines.push(pc.dim(t.addNext(next)));
  console.log(lines.join("\n\n"));
}
