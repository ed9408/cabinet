import { describe, expect, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CLI = join(import.meta.dir, "../src/cli.ts");
const tmp = () => mkdtempSync(join(tmpdir(), "cabinet-commit-"));

// Git aislado del equipo: sin configuración global ni del sistema. Se usa un archivo vacío real:
// en Windows git no acepta os.devNull ("\\.\nul") como GIT_CONFIG_GLOBAL (INC-015).
const emptyGitConfig = join(tmp(), "gitconfig");
writeFileSync(emptyGitConfig, "");
const isolatedGit = { GIT_CONFIG_GLOBAL: emptyGitConfig, GIT_CONFIG_NOSYSTEM: "1" };
const identity = {
  GIT_AUTHOR_NAME: "Test",
  GIT_AUTHOR_EMAIL: "test@example.com",
  GIT_COMMITTER_NAME: "Test",
  GIT_COMMITTER_EMAIL: "test@example.com",
};
// Sin identidad y sin que git pueda inventarla: así falla el commit igual que en un equipo sin configurar.
const noIdentity = { GIT_CONFIG_COUNT: "1", GIT_CONFIG_KEY_0: "user.useConfigOnly", GIT_CONFIG_VALUE_0: "true" };

function run(cwd: string, cmd: string[], env: Record<string, string> = {}) {
  const r = Bun.spawnSync(cmd, {
    cwd,
    env: { ...process.env, CABINET_HOME: cwd, CABINET_LANG: "es", ...isolatedGit, ...env },
  });
  return { code: r.exitCode, out: r.stdout.toString() + r.stderr.toString() };
}
const cabinet = (cwd: string, args: string[], env?: Record<string, string>) => run(cwd, ["bun", CLI, ...args], env);

describe("commit inicial", () => {
  test("--git --commit crea un único commit con el árbol limpio", () => {
    const dir = tmp();
    const r = cabinet(dir, ["new", "app", "-f", "hono", "-a", "hexagonal", "-y", "--git", "--commit"], identity);
    expect(r.code).toBe(0);
    const app = join(dir, "app");
    expect(run(app, ["git", "log", "--format=%s"]).out.trim()).toBe(
      "chore: estructura inicial (hono + hexagonal) generada con cabinet",
    );
    expect(run(app, ["git", "status", "--porcelain"]).out.trim()).toBe("");
  });

  test("en un monorepo el mensaje incluye web y api", () => {
    const dir = tmp();
    cabinet(
      dir,
      ["new", "m", "-f", "monorepo", "-a", "monorepo-basic", "--web-framework", "react", "--web-arch", "fsd",
        "--api-framework", "bun", "--api-arch", "clean", "-y", "--git", "--commit"],
      identity,
    );
    expect(run(join(dir, "m"), ["git", "log", "--format=%s"]).out).toContain("(react + fsd · bun + clean)");
  });

  test("con -y y sin --commit no se crea", () => {
    const dir = tmp();
    cabinet(dir, ["new", "app", "-f", "bun", "-a", "clean", "-y", "--git"], identity);
    expect(run(join(dir, "app"), ["git", "rev-list", "--all"]).out.trim()).toBe("");
  });

  test("la preferencia commit = true se aplica con -y", () => {
    const dir = tmp();
    cabinet(dir, ["config", "set", "commit", "true"]);
    cabinet(dir, ["new", "app", "-f", "bun", "-a", "clean", "-y", "--git"], identity);
    expect(run(join(dir, "app"), ["git", "rev-list", "--count", "HEAD"]).out.trim()).toBe("1");
  });

  test("--commit sin git es un error y no genera nada", () => {
    const dir = tmp();
    const r = cabinet(dir, ["new", "app", "-f", "bun", "-a", "clean", "-y", "--commit"]);
    expect(r.code).toBe(1);
    expect(r.out).toContain("--commit requiere inicializar git");
  });

  test("sin identidad de git: avisa, explica cómo configurarla y el proyecto queda creado", () => {
    const dir = tmp();
    const r = cabinet(dir, ["new", "app", "-f", "bun", "-a", "clean", "-y", "--git", "--commit"], noIdentity);
    expect(r.code).toBe(0);
    expect(r.out).toContain("No se creó el commit inicial");
    expect(r.out).toContain("git config --global user.email");
    expect(run(join(dir, "app"), ["git", "rev-parse", "--is-inside-work-tree"]).out.trim()).toBe("true");
  });
});

test("en Windows solo npm/pnpm se lanzan por el shell (git no: partiría el mensaje del commit)", async () => {
  const { needsShell } = await import("../src/core/exec");
  expect(needsShell("npm", "win32")).toBe(true);
  expect(needsShell("pnpm", "win32")).toBe(true);
  expect(needsShell("git", "win32")).toBe(false);
  expect(needsShell("bun", "win32")).toBe(false);
  expect(needsShell("npm", "linux")).toBe(false);
});
