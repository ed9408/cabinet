/**
 * Genera la fórmula de Homebrew a partir de dist/bin/checksums.txt.
 *   bun run scripts/homebrew.ts <usuario/repositorio> > cabinet.rb   (p. ej. ed9408/cabinet)
 */
import { readFile } from "node:fs/promises";
import { version } from "../package.json";
import { render } from "../src/core/render";

const repo = process.argv[2];
if (!repo?.includes("/")) throw new Error("Uso: bun run scripts/homebrew.ts <usuario/repositorio>");

const vars: Record<string, string> = { repo, version };
for (const line of (await readFile("dist/bin/checksums.txt", "utf8")).trim().split("\n")) {
  const [sha, file] = line.split(/\s+/);
  const key = file?.match(/^cabinet-(\w+)-(\w+)$/);
  if (sha && key) vars[`sha_${key[1]}_${key[2]}`] = sha;
}

const formula = render(await readFile("packaging/homebrew/cabinet.rb.tmpl", "utf8"), vars);
const missing = formula.match(/\{\{\w+\}\}/g);
if (missing) throw new Error(`Faltan valores en la fórmula: ${missing.join(", ")}`);
process.stdout.write(formula);
