import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import pc from "picocolors";
import type { Registry } from "../core/registry";
import { json } from "../core/render";
import { CabinetError } from "../core/types";
import { exampleTemplate, templatesDir, validateTemplateFile } from "../core/user-templates";
import { t, tr } from "../i18n";

export async function templatesCommand(registry: Registry, args: string[]) {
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
