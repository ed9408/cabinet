/**
 * Verificación de los extras (--lint, --tests): genera un proyecto por framework con cada linter,
 * instala, aplica el formato y ejecuta lint, test, build y check:architecture. Tarda varios minutos.
 *
 *   bun run scripts/verify-extras.ts
 *   ONLY=vue,next bun run scripts/verify-extras.ts     # solo esas variantes
 *
 * Los tests de Node sin framework (node --test) necesitan Node real: sin él se omiten (la CI los ejecuta).
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ROOT = mkdtempSync(join(tmpdir(), "cabinet-extras-"));
const CLI = join(import.meta.dir, "../src/cli.ts");
const env = { ...process.env, CABINET_HOME: join(ROOT, ".home"), CABINET_LANG: "es", CABINET_NO_UPDATE_CHECK: "1" };
const hasNode = Bun.spawnSync(["node", "-e", "process.exit(process.versions.bun ? 1 : 0)"]).exitCode === 0;

async function run(cmd: string[], cwd: string, timeoutMs = 400_000) {
  const p = Bun.spawn(cmd, { cwd, env, stdout: "pipe", stderr: "pipe" });
  const timer = setTimeout(() => p.kill(), timeoutMs);
  const [out, err] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text()]);
  clearTimeout(timer);
  return { code: await p.exited, out: out + err };
}

const VARIANTS: [string, string[]][] = [
  ["bun", ["-f", "bun", "-a", "hexagonal"]],
  ["node", ["-f", "node", "-a", "clean", "--pm", "npm"]],
  ["hono-bun", ["-f", "hono", "-a", "ddd", "--pm", "bun"]],
  ["hono-npm", ["-f", "hono", "-a", "layered", "--pm", "npm"]],
  ["express-bun", ["-f", "express", "-a", "vertical-slice", "--pm", "bun"]],
  ["express-npm", ["-f", "express", "-a", "hexagonal", "--pm", "npm"]],
  ["fastify-bun", ["-f", "fastify", "-a", "clean", "--pm", "bun"]],
  ["fastify-npm", ["-f", "fastify", "-a", "vertical-slice", "--pm", "npm"]],
  ["elysia", ["-f", "elysia", "-a", "clean", "--pm", "bun"]],
  ["nest", ["-f", "nestjs", "-a", "clean", "--pm", "bun"]],
  ["nest-modular", ["-f", "nestjs", "-a", "nest-modular", "--pm", "bun"]],
  ["react", ["-f", "react", "-a", "fsd"]],
  ["react-clean", ["-f", "react", "-a", "clean-frontend"]],
  ["vue", ["-f", "vue", "-a", "atomic"]],
  ["svelte", ["-f", "svelte", "-a", "feature-based"]],
  ["solid", ["-f", "solid", "-a", "fsd"]],
  ["solid-clean", ["-f", "solid", "-a", "clean-frontend"]],
  ["angular", ["-f", "angular", "-a", "fsd"]],
  ["angular-clean", ["-f", "angular", "-a", "clean-frontend"]],
  ["vanilla", ["-f", "vanilla", "-a", "fsd"]],
  ["vanilla-clean", ["-f", "vanilla", "-a", "clean-frontend"]],
  ["next", ["-f", "nextjs", "-a", "next-feature-based"]],
  ["nuxt", ["-f", "nuxt", "-a", "nuxt-layers"]],
  ["react-router", ["-f", "react-router", "-a", "react-router-feature-based"]],
  ["react-router-clean", ["-f", "react-router", "-a", "react-router-clean"]],
  ["astro", ["-f", "astro", "-a", "astro-feature-based"]],
  ["astro-clean", ["-f", "astro", "-a", "astro-clean"]],
  ["sveltekit", ["-f", "sveltekit", "-a", "sveltekit-feature-based"]],
  ["sveltekit-clean", ["-f", "sveltekit", "-a", "sveltekit-clean"]],
  ["monorepo", ["-f", "monorepo", "-a", "monorepo-basic", "--web-framework", "vue", "--web-arch", "fsd", "--api-framework", "express", "--api-arch", "ddd", "--pm", "bun"]],
];
const MODES: [string, string[]][] = [
  ["biome+ejemplos", ["--lint", "biome", "--tests", "--with-examples"]],
  ["eslint", ["--lint", "eslint", "--tests", "--no-examples"]],
];
const only = process.env.ONLY?.split(",");
const failures: string[] = [];

for (const [variant, args] of VARIANTS.filter(([v]) => !only || only.includes(v)))
  for (const [mode, modeArgs] of MODES) {
    const id = `${variant}-${mode.replace(/\W+/g, "-")}`;
    const steps: string[] = [];
    let ok = true;
    const step = async (name: string, cmd: string[], cwd: string) => {
      const r = await run(cmd, cwd);
      steps.push(`${name}:${r.code === 0 ? "ok" : "FAIL"}`);
      if (r.code !== 0) {
        ok = false;
        const lines = r.out.split("\n").filter((l) => /error|Error|✖|×|failed|FAIL/.test(l)).slice(0, 4);
        steps.push(`\n      ${lines.join("\n      ").slice(0, 600)}`);
      }
      return r.code === 0;
    };
    if (await step("gen", ["bun", CLI, "new", id, ...args, ...modeArgs, "-y", "--no-install"], ROOT)) {
      const dir = join(ROOT, id);
      await step("install", ["bun", "install"], dir);
      await step("format", ["bun", "run", "format"], dir);
      await step("lint", ["bun", "run", "lint"], dir);
      if (variant === "node" && !hasNode) steps.push("test:omitido (sin Node)");
      else await step("test", ["bun", "run", "test"], dir);
      await step("build", ["bun", "run", "build"], dir);
      await step("rules", ["bun", "run", "check:architecture"], dir);
    }
    if (!ok) failures.push(id);
    console.log(`${ok ? "✔" : "✖"} ${id} · ${steps.join(" ")}`);
  }

console.log(`\nRESUMEN: ${failures.length ? `fallan ${failures.length}: ${failures.join(", ")}` : "todo correcto"}`);
console.log(`Proyectos en ${ROOT}`);
process.exit(failures.length ? 1 : 0);
