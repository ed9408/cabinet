/**
 * Verificación completa del código de ejemplo (--with-examples): genera un proyecto por cada
 * arquitectura y framework, instala dependencias, compila, ejecuta check:architecture y, en backend y
 * Next/Nuxt, levanta el servidor y prueba la API (POST 201, GET 200, 404 y 400). Tarda varios minutos.
 *
 *   bun run scripts/verify-examples.ts                    # los 52 proyectos
 *   ONLY=bun,express-npm bun run scripts/verify-examples.ts   # solo esas variantes de backend
 *
 * Ejecútalo antes de publicar si cambiaste un framework, un ejemplo o un adaptador HTTP.
 */
import { mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const ROOT = mkdtempSync(join(tmpdir(), "cabinet-examples-"));
mkdirSync(ROOT, { recursive: true });
const CLI = join(import.meta.dir, "../src/cli.ts");
const env = { ...process.env, CABINET_HOME: ROOT + "/.home", CABINET_LANG: "es", CABINET_NO_UPDATE_CHECK: "1" };
type R = { id: string; gen: boolean; build?: boolean; rules?: boolean; http?: string; note?: string };
const results: R[] = [];
const run = async (cmd: string[], cwd: string, timeoutMs = 300000, extraEnv = {}) => {
  const p = Bun.spawn(cmd, { cwd, env: { ...env, ...extraEnv }, stdout: "pipe", stderr: "pipe" });
  const timer = setTimeout(() => p.kill(), timeoutMs);
  const [out, err] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text()]);
  clearTimeout(timer); return { code: await p.exited, out: out + err };
};
async function http(base: string): Promise<string> {
  const post = await fetch(`${base}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Ada", email: "ada@example.com" }) });
  type User = { id?: string; name?: string };
  const created = (await post.json().catch(() => ({}))) as User;
  const get = await fetch(`${base}/${created.id}`);
  const got = (await get.json().catch(() => ({}))) as User;
  const missing = await fetch(`${base}/no-existe`);
  const bad = await fetch(`${base}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Ada", email: "mal" }) });
  const ok = post.status === 201 && !!created.id && get.status === 200 && got.name === "Ada" && missing.status === 404 && bad.status === 400;
  return `${ok ? "OK" : "FAIL"} (POST ${post.status}, GET ${get.status}${got.name ? " " + got.name : ""}, 404→${missing.status}, 400→${bad.status})`;
}
async function serve(dir: string, cmd: string[], port: number, path: string, extraEnv = {}): Promise<string> {
  const p = Bun.spawn(cmd, { cwd: dir, env: { ...env, PORT: String(port), NITRO_PORT: String(port), ...extraEnv }, stdout: "pipe", stderr: "pipe" });
  const base = `http://localhost:${port}${path}`;
  try {
    for (let i = 0; i < 60; i++) { try { await fetch(`http://localhost:${port}/`); break; } catch { await Bun.sleep(500); } }
    return await http(base);
  } catch (e) { return `FAIL (${(e as Error).message})`; }
  finally { p.kill(); await p.exited; }
}
let port = 4300;
async function project(id: string, args: string[], opts: { serve?: (dir: string, port: number) => Promise<string> } = {}) {
  const r: R = { id, gen: false }; results.push(r);
  const g = await run(["bun", CLI, "new", id, ...args, "-y", "--with-examples"], ROOT);
  r.gen = g.code === 0; if (!r.gen) { r.note = g.out.slice(-300); return; }
  const dir = join(ROOT, id);
  await run(["bun", "install"], dir, 300000);
  const b = await run(["bun", "run", "build"], dir, 400000); r.build = b.code === 0; if (!r.build) r.note = b.out.split("\n").filter(l => /error|Error/.test(l)).slice(0, 4).join(" | ");
  const c = await run(["bun", "run", "check:architecture"], dir); r.rules = c.code === 0; if (!r.rules) r.note = (r.note ?? "") + " RULES: " + c.out.split("\n").filter(l => /error|warn/.test(l)).slice(0, 3).join(" | ");
  if (opts.serve && r.build) r.http = await opts.serve(dir, port++);
  console.log(`${r.gen && r.build && r.rules && (!r.http || r.http.startsWith("OK")) ? "✔" : "✖"} ${id} · build:${r.build} rules:${r.rules}${r.http ? " http:" + r.http : ""}${r.note ? "\n    " + r.note : ""}`);
}
const startEntry = (dir: string) => { const s = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).scripts.start as string; const e = s.split(" ").pop()!; return e.endsWith(".js") ? e : `${e}.js`; };
const backendServe = (dir: string, p: number) => serve(dir, ["bun", startEntry(dir)], p, "/users");

const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : ["bun", "node", "hono-bun", "hono-npm", "express-bun", "express-npm", "fastify-bun", "fastify-npm", "elysia", "elysia-npm", "nest"];
const backendArchs = ["layered", "clean", "hexagonal", "ddd", "vertical-slice"];
const variants: [string, string[]][] = [["bun", ["-f", "bun"]], ["node", ["-f", "node", "--pm", "npm", "--no-install"]], ["hono-bun", ["-f", "hono", "--pm", "bun"]], ["hono-npm", ["-f", "hono", "--pm", "npm"]], ["express-bun", ["-f", "express", "--pm", "bun"]], ["express-npm", ["-f", "express", "--pm", "npm"]], ["fastify-bun", ["-f", "fastify", "--pm", "bun"]], ["fastify-npm", ["-f", "fastify", "--pm", "npm"]], ["elysia", ["-f", "elysia", "--pm", "bun"]], ["elysia-npm", ["-f", "elysia", "--pm", "npm"]], ["nest", ["-f", "nestjs", "--pm", "bun"]]];
for (const arch of backendArchs) for (const [v, args] of variants.filter(([v]) => ONLY.includes(v))) await project(`${arch}-${v}`, [...args, "-a", arch], { serve: backendServe });
if (!process.env.ONLY) await project("nest-modular", ["-f", "nestjs", "-a", "nest-modular", "--pm", "bun"], { serve: backendServe });
if (!process.env.ONLY) for (const arch of ["fsd", "atomic", "feature-based", "clean-frontend"]) for (const fw of ["react", "vue", "svelte"]) await project(`${arch}-${fw}`, ["-f", fw, "-a", arch]);
const nextServe = (dir: string, p: number) => serve(dir, ["bun", "x", "next", "start", "-p", String(p)], p, "/api/users");
const nuxtServe = (dir: string, p: number) => serve(dir, ["bun", ".output/server/index.mjs"], p, "/api/users");
if (!process.env.ONLY) await project("next-fb", ["-f", "nextjs", "-a", "next-feature-based"], { serve: nextServe });
if (!process.env.ONLY) await project("next-clean", ["-f", "nextjs", "-a", "next-clean"], { serve: nextServe });
if (!process.env.ONLY) await project("nuxt-fb", ["-f", "nuxt", "-a", "nuxt-feature-based"], { serve: nuxtServe });
if (!process.env.ONLY) await project("nuxt-layers", ["-f", "nuxt", "-a", "nuxt-layers"], { serve: nuxtServe });
// SvelteKit con adapter-auto: vite preview sirve el build (páginas y endpoints +server.ts).
const svelteKitServe = (dir: string, p: number) => serve(dir, ["bun", "x", "vite", "preview", "--port", String(p), "--strictPort"], p, "/api/users");
const fullstack = (id: string) => !process.env.ONLY || ONLY.includes(id);
if (fullstack("sveltekit")) await project("sveltekit-fb", ["-f", "sveltekit", "-a", "sveltekit-feature-based"], { serve: svelteKitServe });
// Astro con @astrojs/node (standalone): el build es un servidor que lee PORT.
const astroServe = (dir: string, p: number) => serve(dir, ["bun", "dist/server/entry.mjs"], p, "/api/users");
if (fullstack("astro")) await project("astro-fb", ["-f", "astro", "-a", "astro-feature-based"], { serve: astroServe });
if (fullstack("astro")) await project("astro-clean", ["-f", "astro", "-a", "astro-clean"], { serve: astroServe });
// React Router: react-router-serve sirve el build (SSR y rutas de recursos) y lee PORT.
const reactRouterServe = (dir: string, p: number) => serve(dir, ["bun", "x", "react-router-serve", "./build/server/index.js"], p, "/api/users");
if (fullstack("react-router")) await project("react-router-fb", ["-f", "react-router", "-a", "react-router-feature-based"], { serve: reactRouterServe });
if (fullstack("react-router")) await project("react-router-clean", ["-f", "react-router", "-a", "react-router-clean"], { serve: reactRouterServe });
if (fullstack("sveltekit")) await project("sveltekit-clean", ["-f", "sveltekit", "-a", "sveltekit-clean"], { serve: svelteKitServe });
const bad = results.filter((r) => !(r.gen && r.build && r.rules && (!r.http || r.http.startsWith("OK"))));
console.log(`\nRESUMEN: ${results.length - bad.length}/${results.length} correctos${bad.length ? " · fallan: " + bad.map((r) => r.id).join(", ") : ""}`);
console.log(`Proyectos en ${ROOT}`);
process.exit(bad.length ? 1 : 0);
