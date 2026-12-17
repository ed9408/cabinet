import { afterEach, describe, expect, test } from "bun:test";
import { builtinArchitectures, builtinFrameworks } from "../src/catalog";
import { buildPlan } from "../src/core/generator";
import { Registry } from "../src/core/registry";
import { defaultPackageManager } from "../src/core/runtime";
import type { Runtime } from "../src/core/types";
import { detectLang, lang, setLang, type Text } from "../src/i18n";
import { en } from "../src/i18n/en";
import { es } from "../src/i18n/es";

const registry = new Registry(builtinFrameworks, builtinArchitectures);
const initial = lang;
afterEach(() => setLang(initial));

describe("detección de idioma", () => {
  test.each([
    [{ LANG: "es_CO.UTF-8" }, "en-US", "es"],
    [{ LANG: "es_ES" }, "en-US", "es"],
    [{ LANG: "es" }, "en-US", "es"],
    [{ LANG: "en_US.UTF-8" }, "es-ES", "en"],
    [{ LANG: "fr_FR.UTF-8" }, "es-ES", "en"],
    [{ LANG: "eu_ES.UTF-8" }, "es-ES", "en"], // euskera: no es una variante de español
    [{ LC_ALL: "es_MX.UTF-8", LANG: "en_US.UTF-8" }, "en-US", "es"],
    [{ LC_MESSAGES: "es_AR.UTF-8", LANG: "en_US.UTF-8" }, "en-US", "es"],
    [{ CABINET_LANG: "en", LANG: "es_ES.UTF-8" }, "es-ES", "en"],
    [{ LANG: "C.UTF-8" }, "es-419", "es"], // locale C: se usa el del sistema
    [{}, "es-CO", "es"], // Windows: sin LANG, se usa Intl
    [{}, "de-DE", "en"],
  ] as const)("%o + sistema %s → %s", (env, system, expected) => {
    expect(detectLang(env, system)).toBe(expected);
  });
});

describe("traducciones", () => {
  test("los mensajes en inglés tienen las mismas claves que en español", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(es).sort());
  });

  test("todos los textos del catálogo tienen español e inglés", () => {
    const texts: [string, Text][] = [
      ...builtinFrameworks.flatMap((f) => [
        [`${f.id}.name`, f.name],
        [`${f.id}.description`, f.description],
      ] as [string, Text][]),
      ...builtinArchitectures.flatMap((a) => [
        [`${a.id}.name`, a.name],
        [`${a.id}.description`, a.description],
        ...a.tree.map((n) => [`${a.id}:${n.path}`, n.description] as [string, Text]),
      ] as [string, Text][]),
    ];
    // Los nombres propios (React, Clean Architecture…) pueden ser una cadena; las descripciones no.
    const untranslated = texts.filter(([key, text]) => !key.endsWith(".name") && typeof text === "string");
    expect(untranslated.map(([key]) => key)).toEqual([]);
  });

  test("el proyecto generado sigue el idioma activo", () => {
    const opts = { name: "app", framework: "react", arch: "fsd", pm: "bun" } as const;
    const file = (plan: ReturnType<typeof buildPlan>, path: string) => plan.files.find((f) => f.path === path)!.content;

    setLang("en");
    const english = buildPlan(registry, opts);
    expect(file(english, "ARCHITECTURE.md")).toContain("# Architecture: Feature-Sliced Design");
    expect(file(english, "src/pages/README.md")).toContain("Full pages.");
    expect(file(english, "index.html")).toContain('<html lang="en">');

    setLang("es");
    const spanish = buildPlan(registry, opts);
    expect(file(spanish, "ARCHITECTURE.md")).toContain("# Arquitectura: Feature-Sliced Design");
    expect(file(spanish, "src/pages/README.md")).toContain("Páginas completas.");
  });
});

describe("proyectos sin framework", () => {
  const ids = (runtimes?: Runtime[]) =>
    registry.frameworksFor("backend", { runtimes: runtimes && new Set(runtimes) }).map((f) => f.id);

  test("solo se sugieren si su runtime está instalado", () => {
    expect(ids()).toEqual(expect.arrayContaining(["bun", "node"]));
    expect(ids(["bun"])).toContain("bun");
    expect(ids(["bun"])).not.toContain("node");
    expect(ids(["node"])).not.toContain("bun");
    expect(ids([])).not.toContain("bun");
    expect(ids([])).toContain("hono"); // los frameworks no se ven afectados
  });

  test("admiten todas las arquitecturas backend salvo las de un framework concreto", () => {
    for (const id of ["bun", "node"]) {
      const archs = registry.archsFor(id).map((a) => a.id);
      expect(archs).toEqual(["layered", "clean", "hexagonal", "ddd", "vertical-slice"]);
    }
  });

  test("no añaden dependencias de ejecución", () => {
    for (const id of ["bun", "node"]) {
      const plan = buildPlan(registry, { name: "svc", framework: id, arch: "clean", pm: "bun" });
      const pkg = JSON.parse(plan.files.find((f) => f.path === "package.json")!.content);
      expect(pkg.dependencies).toBeUndefined();
    }
  });
});

describe("Express y Hono se adaptan al runtime del gestor de paquetes", () => {
  const generate = (framework: string, pm: "bun" | "npm" | "pnpm") => {
    const plan = buildPlan(registry, { name: "api", framework, arch: "layered", pm });
    const file = (path: string) => plan.files.find((f) => f.path === path)!.content;
    return { pkg: JSON.parse(file("package.json")), index: file("src/index.ts"), tsconfig: JSON.parse(file("tsconfig.json")) };
  };

  test.each(["express", "hono"])("%s con bun no depende de Node", (fw) => {
    const { pkg, tsconfig } = generate(fw, "bun");
    expect(Object.values(pkg.scripts).join(" ")).not.toMatch(/\b(node|tsx)\b/);
    expect(pkg.devDependencies).toHaveProperty("@types/bun");
    expect(pkg.devDependencies).not.toHaveProperty("tsx");
    expect(pkg.dependencies).not.toHaveProperty("@hono/node-server");
    expect(tsconfig.compilerOptions.types).toEqual(["bun"]);
  });

  test.each([
    ["express", "npm"],
    ["express", "pnpm"],
    ["hono", "npm"],
    ["hono", "pnpm"],
  ] as const)("%s con %s usa Node.js", (fw, pm) => {
    const { pkg, tsconfig } = generate(fw, pm);
    expect(pkg.scripts.start).toBe("node dist/index.js");
    expect(pkg.devDependencies).toHaveProperty("tsx");
    expect(pkg.devDependencies).not.toHaveProperty("@types/bun");
    expect(tsconfig.compilerOptions.types).toEqual(["node"]);
  });

  test("Hono en Node usa @hono/node-server", () => {
    const { pkg, index } = generate("hono", "npm");
    expect(pkg.dependencies).toHaveProperty("@hono/node-server");
    expect(index).toContain('from "@hono/node-server"');
    expect(generate("hono", "bun").index).not.toContain("@hono/node-server");
  });
});

describe("NestJS se adapta al runtime del gestor de paquetes", () => {
  const generate = (pm: "bun" | "npm" | "pnpm", arch = "nest-modular") => {
    const plan = buildPlan(registry, { name: "api", framework: "nestjs", arch, pm });
    return { plan, file: (path: string) => plan.files.find((f) => f.path === path)?.content };
  };

  test("con bun: tsc compila y Bun ejecuta, sin depender de node", () => {
    const pkg = JSON.parse(generate("bun").file("package.json")!);
    expect(pkg.scripts).toMatchObject({ dev: "nest start --watch --exec bun", build: "nest build", start: "bun dist/main.js" });
  });

  test.each(["npm", "pnpm"] as const)("con %s: Node.js", (pm) => {
    const pkg = JSON.parse(generate(pm).file("package.json")!);
    expect(pkg.scripts.start).toBe("node dist/main");
    expect(pkg.scripts.dev).toBe("nest start --watch");
  });

  test.each(["nest-modular", "hexagonal", "clean"])("incluye WrapperType en common/ (%s)", (arch) => {
    const { file } = generate("bun", arch);
    expect(file("src/common/types/wrapper-type.ts")).toContain("export type WrapperType<T> = T;");
    expect(file("src/common/types/README.md")).toContain("forwardRef");
  });
});

describe("gestor de paquetes por defecto", () => {
  test.each([
    [["bun", "npm", "pnpm"], "bun"],
    [["npm", "pnpm"], "npm"],
    [["pnpm"], "pnpm"],
    [["pnpm", "npm"], "npm"], // el orden de preferencia no depende del orden de detección
    [[], "bun"],
  ] as const)("instalados %o → %s", (installed, expected) => {
    expect(defaultPackageManager(new Set(installed))).toBe(expected);
  });
});
