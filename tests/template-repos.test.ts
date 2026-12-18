import { describe, expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { templatesCommand } from "../src/commands/templates";
import { complete } from "../src/core/complete";
import { listRepos, repoName, templateFilesIn } from "../src/core/template-repos";
import { createRegistry, exampleTemplate } from "../src/core/user-templates";
import { setLang } from "../src/i18n";

setLang("es");
const tmp = () => mkdtempSync(join(tmpdir(), "cabinet-repo-"));
const git = (cwd: string, ...args: string[]) =>
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...args], { cwd, stdio: "pipe" });

/** Crea un repositorio git con estos archivos (rutas relativas) y un commit. */
function sourceRepo(files: Record<string, unknown>): string {
  const dir = tmp();
  git(dir, "init", "-q");
  commitFiles(dir, files);
  return dir;
}
function commitFiles(dir: string, files: Record<string, unknown>) {
  for (const [path, data] of Object.entries(files)) {
    mkdirSync(join(dir, path, ".."), { recursive: true });
    writeFileSync(join(dir, path), typeof data === "string" ? data : JSON.stringify(data));
  }
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "x");
}

/** Ejecuta `cabinet templates …` con la carpeta de plantillas `home` y devuelve lo que imprime. */
async function templates(home: string, args: string[], flags = {}) {
  const prev = process.env.CABINET_TEMPLATES_DIR;
  process.env.CABINET_TEMPLATES_DIR = home;
  const out: string[] = [];
  const log = console.log;
  console.log = (...a: unknown[]) => out.push(a.join(" "));
  try {
    const { registry } = await createRegistry(home);
    await templatesCommand(registry, args, flags);
  } finally {
    console.log = log;
    if (prev === undefined) delete process.env.CABINET_TEMPLATES_DIR;
    else process.env.CABINET_TEMPLATES_DIR = prev;
  }
  return out.join("\n");
}

describe("repositorios de plantillas", () => {
  test("nombre local a partir de la URL", () => {
    expect(repoName("https://github.com/equipo/Arquitecturas.git")).toBe("arquitecturas");
    expect(repoName("git@github.com:equipo/plantillas.git")).toBe("plantillas");
    expect(repoName("/ruta/local/repo/")).toBe("repo");
    expect(repoName("C:\\repos\\mis-plantillas")).toBe("mis-plantillas");
  });

  test("lee los JSON de la raíz y de templates/, sin package.json ni tsconfig", () => {
    const dir = tmp();
    for (const f of ["a.json", "package.json", "tsconfig.base.json", "templates/b.json", "otra/c.json"]) {
      mkdirSync(join(dir, f, ".."), { recursive: true });
      writeFileSync(join(dir, f), "{}");
    }
    expect(templateFilesIn(dir).map((f) => f.slice(dir.length + 1).replace(/\\/g, "/"))).toEqual(["a.json", "templates/b.json"]);
  });

  test("add instala el repositorio, sus plantillas se pueden usar, y update y remove funcionan", async () => {
    const src = sourceRepo({ "templates/equipo.json": exampleTemplate("equipo"), "package.json": { name: "x" } });
    const home = tmp();
    expect(await templates(home, ["add", src], { name: "equipo-repo" })).toContain('Repositorio "equipo-repo" añadido con 1 plantilla(s): equipo');
    const { registry, warnings } = await createRegistry(home);
    expect(warnings).toEqual([]);
    expect(registry.arch("equipo").source).toContain(join("equipo-repo", "templates", "equipo.json"));

    const [repo] = await listRepos(home);
    expect(repo!.name).toBe("equipo-repo");
    expect(repo!.url.replace(/\\/g, "/")).toContain(src.replace(/\\/g, "/").split("/").at(-1)!);
    await expect(templates(home, ["add", src], { name: "equipo-repo" })).rejects.toThrow("Ya hay un repositorio");

    expect(await templates(home, ["update"])).toContain("ya estaba al día");
    commitFiles(src, { "otra.json": exampleTemplate("otra") });
    expect(await templates(home, ["update", "equipo-repo"])).toMatch(/actualizado \w+ → \w+/);
    expect((await createRegistry(home)).registry.architectures.map((a) => a.id)).toContain("otra");

    expect(await templates(home, ["remove", "equipo-repo"])).toContain("eliminado");
    expect(existsSync(join(home, "equipo-repo"))).toBe(false);
    await expect(templates(home, ["remove", "equipo-repo"])).rejects.toThrow("No hay ningún repositorio");
  });

  test("un repositorio sin plantillas válidas no se instala ni deja restos", async () => {
    const src = sourceRepo({ "rota.json": { id: "Mal" }, "README.md": "x" });
    const home = tmp();
    await expect(templates(home, ["add", src])).rejects.toThrow("ninguna plantilla válida");
    expect((await listRepos(home)).length).toBe(0);
    expect(existsSync(home) ? readdirSync(home) : []).toEqual([]);
  });

  test("una URL que no existe o un nombre inválido fallan con un error claro", async () => {
    const home = tmp();
    await expect(templates(home, ["add", join(home, "no-existe")])).rejects.toThrow("git clone");
    await expect(templates(home, ["add", "https://example.com/x.git"], { name: "Mal Nombre" })).rejects.toThrow("Nombre de repositorio no válido");
    await expect(templates(home, ["add"])).rejects.toThrow("Uso: cabinet templates add");
  });

  test("avisa si dos plantillas usan el mismo id", async () => {
    const home = tmp();
    writeFileSync(join(home, "equipo.json"), JSON.stringify(exampleTemplate("equipo")));
    await templates(home, ["add", sourceRepo({ "equipo.json": exampleTemplate("equipo") })], { name: "r" });
    const { warnings } = await createRegistry(home);
    expect(warnings.join("\n")).toContain('Dos plantillas usan el id "equipo"');
  });

  test("autocompletado: subcomandos y repositorios instalados", async () => {
    const home = tmp();
    await templates(home, ["add", sourceRepo({ "a.json": exampleTemplate("a") })], { name: "mi-repo" });
    process.env.CABINET_TEMPLATES_DIR = home;
    try {
      const { registry } = await createRegistry(home);
      const values = (words: string[], current = "") => (complete(registry, words, current) as { value: string }[]).map((c) => c.value);
      expect(values(["templates"])).toEqual(["list", "path", "init", "validate", "add", "update", "remove"]);
      expect(values(["templates", "update"])).toEqual(["mi-repo"]);
      expect(values(["templates", "add", "url"], "--")).toEqual(["--name", "--ref"]);
    } finally {
      delete process.env.CABINET_TEMPLATES_DIR;
    }
  });
});
