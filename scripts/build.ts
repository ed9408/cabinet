/**
 * Compila ejecutables autónomos de cabinet para cada plataforma.
 *   bun run build            → todas las plataformas
 *   bun run build --current  → solo la plataforma actual
 * Salida: dist/bin/cabinet-<os>-<arch>[.exe] + checksums.txt (sha256)
 */
import { $ } from "bun";
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { basename } from "node:path";

const TARGETS = [
  ["darwin", "arm64"],
  ["darwin", "x64"],
  ["linux", "x64"],
  ["linux", "arm64"],
  ["windows", "x64"],
] as const;

const current = process.argv.includes("--current");
const platform = process.platform === "win32" ? "windows" : process.platform;
const targets = current ? TARGETS.filter(([os, arch]) => os === platform && arch === process.arch) : TARGETS;
if (!targets.length) throw new Error(`Plataforma no soportada: ${platform}-${process.arch}`);

await rm("dist/bin", { recursive: true, force: true });
await mkdir("dist/bin", { recursive: true });

const outputs: string[] = [];
for (const [os, arch] of targets) {
  const out = `dist/bin/cabinet-${os}-${arch}${os === "windows" ? ".exe" : ""}`;
  console.log(`→ ${out}`);
  await $`bun build src/cli.ts --compile --minify --sourcemap=none --target=bun-${os}-${arch} --outfile ${out}`.quiet();
  outputs.push(out);
}

const sums = await Promise.all(
  outputs.map(async (f) => `${createHash("sha256").update(await readFile(f)).digest("hex")}  ${basename(f)}`),
);
await writeFile("dist/bin/checksums.txt", sums.join("\n") + "\n");
console.log(`✔ ${outputs.length} ejecutables + checksums.txt en dist/bin`);
