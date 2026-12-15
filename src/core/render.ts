/** Sustituye `{{clave}}` por su valor; las claves desconocidas se dejan tal cual. */
export function render(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, key: string) => vars[key] ?? match);
}

export const json = (value: unknown) => JSON.stringify(value, null, 2) + "\n";

/** Quita la indentación común de un template literal multilínea. */
export function dedent(text: string): string {
  const lines = text.replace(/^\n/, "").replace(/\n\s*$/, "").split("\n");
  const indent = Math.min(
    ...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length),
  );
  return lines.map((l) => l.slice(indent)).join("\n") + "\n";
}
