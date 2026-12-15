import type { Plan } from "./types";

interface Node {
  children: Map<string, Node>;
  dir: boolean;
}

/** Representa el plan como árbol de texto. Omite los README de cada capa para no saturar la vista. */
export function renderTree(plan: Plan): string {
  const root: Node = { children: new Map(), dir: true };
  const add = (path: string, dir: boolean) => {
    let node = root;
    const parts = path.split("/");
    parts.forEach((part, i) => {
      const isLast = i === parts.length - 1;
      let child = node.children.get(part);
      if (!child) {
        child = { children: new Map(), dir: !isLast || dir };
        node.children.set(part, child);
      }
      node = child;
    });
  };
  for (const d of plan.dirs) add(d, true);
  for (const f of plan.files) {
    if (f.path.endsWith("/README.md") && plan.dirs.includes(f.path.slice(0, -"/README.md".length)))
      continue;
    add(f.path, false);
  }

  const lines = [`${plan.name}/`];
  const walk = (node: Node, prefix: string) => {
    const entries = [...node.children.entries()].sort(([a, x], [b, y]) =>
      x.dir === y.dir ? a.localeCompare(b) : x.dir ? -1 : 1,
    );
    entries.forEach(([name, child], i) => {
      const last = i === entries.length - 1;
      lines.push(`${prefix}${last ? "└── " : "├── "}${name}${child.dir ? "/" : ""}`);
      walk(child, prefix + (last ? "    " : "│   "));
    });
  };
  walk(root, "");
  return lines.join("\n");
}
