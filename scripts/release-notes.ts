/**
 * Imprime la sección de CHANGELOG.md de una versión (las notas de la release de GitHub).
 *   bun run scripts/release-notes.ts 0.2.0 > notes.md
 * Termina con error si la versión no tiene sección, para que el workflow se detenga antes de publicar.
 */
import { readFile } from "node:fs/promises";

const version = process.argv[2]?.replace(/^v/, "");
if (!version) throw new Error("Uso: bun run scripts/release-notes.ts <versión>");

const changelog = await readFile("CHANGELOG.md", "utf8");
const start = changelog.search(new RegExp(`^## \\[${version.replace(/\./g, "\\.")}\\]`, "m"));
if (start < 0) {
  console.error(`CHANGELOG.md no tiene una sección "## [${version}]": añádela antes de publicar.`);
  process.exit(1);
}
const body = changelog.slice(start).split("\n").slice(1); // sin el título: GitHub ya muestra la versión
const end = body.findIndex((line) => /^## \[|^\[[^\]]+\]: /.test(line));
process.stdout.write(body.slice(0, end < 0 ? undefined : end).join("\n").trim() + "\n");
