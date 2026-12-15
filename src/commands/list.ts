import pc from "picocolors";
import type { Registry } from "../core/registry";
import { detectRuntimes } from "../core/runtime";
import { CabinetError, PROJECT_TYPES, TYPE_LABELS, type ProjectType } from "../core/types";
import { t, tr } from "../i18n";

export function listCommand(registry: Registry, what: string | undefined, flags: { type?: string; framework?: string }) {
  if (flags.type && !PROJECT_TYPES.includes(flags.type as ProjectType))
    throw new CabinetError(t.invalidType(flags.type, [...PROJECT_TYPES]));
  const types = PROJECT_TYPES.filter((v) => !flags.type || v === flags.type);
  const out: string[] = [];

  if (what === "archs" || what === "architectures") {
    for (const a of registry.architectures) {
      if (!a.appliesTo.some((v) => types.includes(v))) continue;
      if (flags.framework && !registry.archsFor(flags.framework).includes(a)) continue;
      const scope = `${a.appliesTo.join(", ")}${a.frameworks ? ` · ${t.only} ${a.frameworks.join(", ")}` : ""}`;
      const origin = a.source === "builtin" ? "" : pc.yellow(` [${a.source}]`);
      out.push(`${pc.bold(a.id.padEnd(20))} ${tr(a.name)}${origin}`, pc.dim(`${" ".repeat(21)}${scope}`), "");
    }
  } else if (what === undefined || what === "frameworks") {
    for (const type of types) {
      const fws = registry.frameworksFor(type).filter((f) => !flags.framework || f.id === flags.framework);
      if (!fws.length) continue;
      out.push(pc.bold(pc.cyan(TYPE_LABELS[type])));
      for (const fw of fws) {
        const missing = fw.runtime && !detectRuntimes().has(fw.runtime) ? pc.yellow(` (${fw.runtime}: ${t.notDetected})`) : "";
        out.push(`  ${pc.bold(fw.id.padEnd(12))} ${tr(fw.name)}${missing} ${pc.dim(`— ${tr(fw.description)}`)}`);
        if (what === "frameworks") continue;
        for (const a of registry.archsFor(fw.id)) out.push(`    ${pc.green("•")} ${a.id.padEnd(20)} ${pc.dim(tr(a.name))}`);
      }
      out.push("");
    }
  } else {
    throw new CabinetError(t.cannotList(what));
  }
  console.log(out.join("\n").trimEnd());
}
