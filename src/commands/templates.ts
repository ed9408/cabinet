import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import pc from "picocolors";
import type { Registry } from "../core/registry";
import { json } from "../core/render";
import { CabinetError } from "../core/types";
import { cloneRepo, listRepos, removeRepo, templateFilesIn, updateRepo } from "../core/template-repos";
import { exampleTemplate, templatesDir, validateTemplateFile } from "../core/user-templates";
import { t, tr } from "../i18n";

export interface TemplatesFlags {
  name?: string;
  ref?: string;
}

/** Valida las plantillas de un repositorio clonado: devuelve sus ids o falla si no hay ninguna válida. */
async function repoTemplates(dir: string): Promise<{ ids: string[]; errors: string[] }> {
  const ids: string[] = [];
  const errors: string[] = [];
  for (const file of templateFilesIn(dir)) {
    const result = await validateTemplateFile(file);
    if (result.ok) ids.push(result.arch.id);
    else errors.push(`${file.slice(dir.length + 1)}: ${result.errors.join("; ")}`);
  }
  if (!ids.length) throw new CabinetError(t.tplRepoNoTemplates(errors));
  return { ids, errors };
}

export async function templatesCommand(registry: Registry, args: string[], flags: TemplatesFlags = {}) {
  const [sub, arg] = args;
  const dir = templatesDir();
  switch (sub) {
    case undefined:
    case "list": {
      const user = registry.architectures.filter((a) => a.source !== "builtin");
      console.log(`${t.tplDirectory}: ${dir}\n`);
      console.log(
        user.length
          ? user.map((a) => `${pc.bold(a.id.padEnd(20))} ${tr(a.name)} ${pc.dim(a.source ?? "")}`).join("\n")
          : pc.dim(t.tplNone),
      );
      const repos = await listRepos(dir);
      if (repos.length) {
        console.log(`\n${pc.bold(t.tplRepos)}`);
        for (const r of repos) console.log(`${pc.bold(r.name.padEnd(20))} ${r.url} ${pc.dim(r.commit)}`);
      }
      return;
    }
    case "add": {
      if (!arg) throw new CabinetError(t.tplAddUsage);
      console.log(pc.dim(t.tplCloning(arg)));
      const { name, result } = await cloneRepo(dir, arg, flags, repoTemplates);
      for (const e of result.errors) console.log(pc.yellow(`! ${e}`));
      console.log(`${pc.green("✔")} ${t.tplRepoAdded(name, result.ids)}`);
      return;
    }
    case "update": {
      const names = arg ? [arg] : (await listRepos(dir)).map((r) => r.name);
      if (!names.length) return console.log(pc.dim(t.tplNoRepos));
      for (const name of names) {
        const { before, after } = await updateRepo(dir, name);
        console.log(`${pc.green("✔")} ${t.tplRepoUpdated(name, before, after)}`);
      }
      return;
    }
    case "remove":
    case "rm": {
      if (!arg) throw new CabinetError(t.tplRemoveUsage);
      await removeRepo(dir, arg);
      console.log(`${pc.green("✔")} ${t.tplRepoRemoved(arg)}`);
      return;
    }
    case "path":
      console.log(dir);
      return;
    case "init": {
      if (!arg || !/^[a-z0-9][a-z0-9-]*$/.test(arg)) throw new CabinetError(t.tplInitUsage);
      const file = join(dir, `${arg}.json`);
      await mkdir(dir, { recursive: true });
      try {
        await writeFile(file, json(exampleTemplate(arg)), { flag: "wx" });
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === "EEXIST") throw new CabinetError(t.tplExists(file));
        throw e;
      }
      console.log(t.tplCreated(file));
      return;
    }
    case "validate": {
      if (!arg) throw new CabinetError(t.tplValidateUsage);
      const result = await validateTemplateFile(arg);
      if (!result.ok) throw new CabinetError(t.tplInvalid(result.errors));
      console.log(`${pc.green("✔")} ${t.tplValid(result.arch.id, tr(result.arch.name))}`);
      return;
    }
    default:
      throw new CabinetError(t.tplUnknownSub(sub));
  }
}
