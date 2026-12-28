/**
 * Verificación de `cabinet add`: genera proyectos reales (con Biome y con ESLint + Prettier), instala,
 * añade elementos y comprueba que el proyecto sigue pasando lint (sin formatear antes: lo añadido debe
 * venir ya formateado), test, build y check:architecture. Además, en FSD, Clean, SvelteKit, Astro y React Router, un import prohibido en lo
 * añadido debe hacer fallar check:architecture. Tarda varios minutos.
 *
 *   bun run scripts/verify-add.ts
 *   ONLY=react,nest bun run scripts/verify-add.ts     # solo esas variantes
 */
import { appendFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ROOT = mkdtempSync(join(tmpdir(), "cabinet-add-"));
const CLI = join(import.meta.dir, "../src/cli.ts");
const hasNode = Bun.spawnSync(["node", "-e", "process.exit(process.versions.bun ? 1 : 0)"]).exitCode === 0;
const env = { ...process.env, CABINET_HOME: join(ROOT, ".home"), CABINET_LANG: "es", CABINET_NO_UPDATE_CHECK: "1" };

async function run(cmd: string[], cwd: string, timeoutMs = 400_000) {
  const p = Bun.spawn(cmd, { cwd, env, stdout: "pipe", stderr: "pipe" });
  const timer = setTimeout(() => p.kill(), timeoutMs);
  const [out, err] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text()]);
  clearTimeout(timer);
  return { code: await p.exited, out: out + err };
}

/** [variante, argumentos de `new`, elementos a añadir ([elemento, nombre, ...flags])] */
const VARIANTS: [string, string[], string[][]][] = [
  ["react", ["-f", "react", "-a", "fsd"], [["page", "home"], ["widget", "header"], ["feature", "payments"], ["feature", "orders"], ["entity", "user-profile"]]],
  ["vue", ["-f", "vue", "-a", "fsd"], [["feature", "payments"]]],
  ["svelte", ["-f", "svelte", "-a", "feature-based"], [["feature", "payments"]]],
  ["hono-ddd", ["-f", "hono", "-a", "ddd", "--pm", "bun"], [["context", "billing"]]],
  ["express-slice", ["-f", "express", "-a", "vertical-slice", "--pm", "npm"], [["slice", "orders/create-order"]]],
  ["fastify-hexagonal", ["-f", "fastify", "-a", "hexagonal", "--pm", "npm"], [["resource", "payment"]]],
  ["fastify-ddd", ["-f", "fastify", "-a", "ddd", "--pm", "bun"], [["context", "billing"]]],
  ["elysia-layered", ["-f", "elysia", "-a", "layered", "--pm", "bun"], [["resource", "payment"]]],
  ["nest", ["-f", "nestjs", "-a", "nest-modular", "--pm", "bun"], [["module", "billing"], ["module", "user-profiles"]]],
  ["next", ["-f", "nextjs", "-a", "next-feature-based"], [["feature", "payments"]]],
  ["nuxt", ["-f", "nuxt", "-a", "nuxt-feature-based"], [["feature", "payments"]]],
  ["react-router", ["-f", "react-router", "-a", "react-router-feature-based"], [["feature", "payments"], ["feature", "orders"]]],
  ["react-router-clean", ["-f", "react-router", "-a", "react-router-clean"], [["resource", "payment"]]],
  ["astro", ["-f", "astro", "-a", "astro-feature-based"], [["feature", "payments"], ["feature", "orders"]]],
  ["astro-clean", ["-f", "astro", "-a", "astro-clean"], [["resource", "payment"]]],
  ["sveltekit", ["-f", "sveltekit", "-a", "sveltekit-feature-based"], [["feature", "payments"], ["feature", "orders"]]],
  ["sveltekit-clean", ["-f", "sveltekit", "-a", "sveltekit-clean"], [["resource", "payment"]]],
  ["nuxt-layers", ["-f", "nuxt", "-a", "nuxt-layers"], [["layer", "billing"]]],
  ["layered-hono", ["-f", "hono", "-a", "layered", "--pm", "npm"], [["resource", "payment"], ["resource", "user-profile"]]],
  ["clean-node", ["-f", "node", "-a", "clean", "--pm", "npm"], [["resource", "payment"]]],
  ["clean-nest", ["-f", "nestjs", "-a", "clean", "--pm", "bun"], [["resource", "payment"]]],
  ["hexagonal-express", ["-f", "express", "-a", "hexagonal", "--pm", "npm"], [["resource", "payment"]]],
  ["hexagonal-node", ["-f", "node", "-a", "hexagonal", "--pm", "npm"], [["resource", "payment"]]],
  ["react-clean", ["-f", "react", "-a", "clean-frontend"], [["resource", "payment"]]],
  ["next-clean", ["-f", "nextjs", "-a", "next-clean"], [["resource", "payment"]]],
  ["atomic-react", ["-f", "react", "-a", "atomic"], [["atom", "button"], ["molecule", "search-box"], ["organism", "site-header"], ["template", "main-layout"]]],
  ["atomic-vue", ["-f", "vue", "-a", "atomic"], [["atom", "base-button"], ["molecule", "search-box"], ["organism", "site-header"], ["template", "main-layout"]]],
  ["atomic-svelte", ["-f", "svelte", "-a", "atomic"], [["atom", "button"], ["molecule", "search-box"], ["organism", "site-header"], ["template", "main-layout"]]],
  ["solid", ["-f", "solid", "-a", "feature-based"], [["feature", "payments"]]],
  ["atomic-solid", ["-f", "solid", "-a", "atomic"], [["atom", "button"], ["molecule", "search-box"], ["organism", "site-header"], ["template", "main-layout"]]],
  ["angular", ["-f", "angular", "-a", "feature-based"], [["feature", "payments"]]],
  ["atomic-angular", ["-f", "angular", "-a", "atomic"], [["atom", "button"], ["molecule", "search-box"], ["organism", "site-header"], ["template", "main-layout"]]],
  ["vanilla", ["-f", "vanilla", "-a", "fsd"], [["feature", "payments"], ["entity", "user-profile"]]],
  ["atomic-vanilla", ["-f", "vanilla", "-a", "atomic"], [["atom", "button"], ["molecule", "search-box"], ["organism", "site-header"], ["template", "main-layout"]]],
  [
    "monorepo",
    ["-f", "monorepo", "-a", "monorepo-packages", "--web-framework", "react", "--web-arch", "fsd", "--api-framework", "nestjs", "--api-arch", "nest-modular", "--pm", "bun"],
    [["package", "utils"], ["feature", "payments", "--app", "web"], ["module", "billing"]],
  ],
];
const MODES: [string, string[]][] = [
  ["biome+ejemplos", ["--lint", "biome", "--tests", "--with-examples"]],
  ["eslint", ["--lint", "eslint", "--tests", "--no-examples"]],
];
const only = process.env.ONLY?.split(",");
const failures: string[] = [];

for (const [variant, args, elements] of VARIANTS.filter(([v]) => !only || only.includes(v)))
  for (const [mode, modeArgs] of MODES) {
    const id = `${variant}-${mode.replace(/\W+/g, "-")}`;
    const steps: string[] = [];
    let ok = true;
    const step = async (name: string, cmd: string[], cwd: string, expectFail = false) => {
      const r = await run(cmd, cwd);
      const passed = expectFail ? r.code !== 0 : r.code === 0;
      steps.push(`${name}:${passed ? "ok" : "FAIL"}`);
      if (!passed) {
        ok = false;
        const lines = r.out.split("\n").filter((l) => /error|Error|✖|×|failed|FAIL|format|Formatter/.test(l)).slice(0, 6);
        steps.push(`\n      ${lines.join("\n      ").slice(0, 800)}`);
      }
      return passed;
    };
    if (await step("gen", ["bun", CLI, "new", id, ...args, ...modeArgs, "-y", "--no-install"], ROOT)) {
      const dir = join(ROOT, id);
      await step("install", ["bun", "install"], dir);
      await step("format", ["bun", "run", "format"], dir);
      for (const [element, name, ...flags] of elements)
        await step(`add ${element}`, ["bun", CLI, "add", element!, name!, ...flags, "-y"], dir);
      await step("lint", ["bun", "run", "lint"], dir);
      if (variant.endsWith("-node") && !hasNode) steps.push("test:omitido (sin Node)");
      else await step("test", ["bun", "run", "test"], dir);
      await step("build", ["bun", "run", "build"], dir);
      await step("rules", ["bun", "run", "check:architecture"], dir);
      if (variant === "react") {
        // Las reglas cubren lo añadido: una feature no puede importar otra.
        appendFileSync(join(dir, "src/features/orders/index.ts"), 'export * from "@/features/payments";\n');
        await step("regla-violada", ["bun", "run", "check:architecture"], dir, true);
      }
      if (variant === "react-router") {
        appendFileSync(join(dir, "app/features/orders/index.ts"), 'export * from "~/features/payments";\n');
        await step("regla-violada", ["bun", "run", "check:architecture"], dir, true);
      }
      if (variant === "astro") {
        appendFileSync(join(dir, "src/features/orders/index.ts"), 'export * from "@/features/payments";\n');
        await step("regla-violada", ["bun", "run", "check:architecture"], dir, true);
      }
      if (variant === "sveltekit") {
        // Con el alias #lib/…js de SvelteKit 3, dependency-cruiser también ve las dependencias.
        appendFileSync(join(dir, "src/lib/features/orders/index.ts"), 'export * from "#lib/features/payments/index.js";\n');
        await step("regla-violada", ["bun", "run", "check:architecture"], dir, true);
      }
      if (variant === "clean-nest") {
        // El dominio del recurso añadido no puede depender de la infraestructura.
        appendFileSync(
          join(dir, "src/domain/entities/payment.ts"),
          'export { InMemoryPaymentRepository } from "../../infrastructure/repositories/in-memory-payment-repository";\n',
        );
        await step("regla-violada", ["bun", "run", "check:architecture"], dir, true);
      }
    }
    if (!ok) failures.push(id);
    console.log(`${ok ? "✔" : "✖"} ${id} · ${steps.join(" ")}`);
  }

console.log(`\nRESUMEN: ${failures.length ? `fallan ${failures.length}: ${failures.join(", ")}` : "todo correcto"}`);
console.log(`Proyectos en ${ROOT}`);
process.exit(failures.length ? 1 : 0);
