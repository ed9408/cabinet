import { describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { builtinArchitectures, builtinFrameworks } from "../src/catalog";
import {
  buildAddPlan,
  currentApp,
  findProject,
  nameVars,
  projectTargets,
  registerNestModule,
  resolveElement,
  sortImports,
  unindentScript,
  validateElementName,
  writeAddPlan,
} from "../src/core/add";
import { complete } from "../src/core/complete";
import { buildPlan, writePlan } from "../src/core/generator";
import { Registry } from "../src/core/registry";
import type { GenerateOptions } from "../src/core/types";
import { validateTemplate } from "../src/core/user-templates";
import { setLang } from "../src/i18n";

setLang("es");
const registry = new Registry(builtinFrameworks, builtinArchitectures);
const tmp = () => mkdtempSync(join(tmpdir(), "cabinet-add-"));

/** Genera un proyecto real en una carpeta temporal y devuelve su ruta. */
async function project(opts: Omit<GenerateOptions, "name" | "pm"> & { pm?: GenerateOptions["pm"] }) {
  return writePlan(buildPlan(registry, { name: "app", pm: "npm", ...opts }), tmp());
}

async function add(root: string, element: string, name: string, opts: { app?: string; cwd?: string } = {}) {
  const { file } = await findProject(opts.cwd ?? root);
  const [choice] = resolveElement(projectTargets(registry, file), element, { app: opts.app, cwdApp: currentApp(root, opts.cwd ?? root) });
  const plan = buildAddPlan(choice!, name, file, root);
  return { plan, ...(await writeAddPlan(plan, root)) };
}

describe("catálogo de elementos", () => {
  const withElements = builtinArchitectures.filter((a) => a.elements?.length);

  test("todas las arquitecturas internas tienen elementos", () => {
    expect(withElements.map((a) => a.id).sort()).toEqual(
      ["astro-clean", "astro-feature-based", "atomic", "clean", "clean-frontend", "ddd", "feature-based", "fsd", "hexagonal", "layered", "next-clean", "monorepo-basic", "monorepo-packages", "next-feature-based", "nest-modular", "nuxt-feature-based", "nuxt-layers", "react-router-clean", "react-router-feature-based", "sveltekit-clean", "sveltekit-feature-based", "vertical-slice"].sort(),
    );
  });

  test("cada elemento genera rutas dentro del proyecto y sin variables sin sustituir, en cada framework", () => {
    for (const arch of withElements)
      for (const fw of builtinFrameworks.filter((f) => registry.isCompatible(arch, f)))
        for (const element of arch.elements!) {
          const name = element.segments === 2 ? "users/delete-user" : "user-profile";
          const plan = buildAddPlan(
            { target: { prefix: "", fw, arch }, element },
            name,
            { name: "demo", framework: fw.id, arch: arch.id, pm: "bun" },
            "/x",
          );
          const where = `${arch.id}/${fw.id}/${element.id}`;
          if (element.path) expect(plan.path, where).toMatch(/user-profile|UserProfile|delete-user/);
          expect(plan.files.length, where).toBeGreaterThan(0);
          for (const f of plan.files) {
            expect(f.path.startsWith(plan.path ?? fw.srcDir), `${where}: ${f.path}`).toBe(true);
            expect(f.path, where).toMatch(/user-profile|UserProfile|delete-user/);
            expect(f.content, `${where}: ${f.path}`).not.toContain("{{");
            // Imports adaptados al framework: sin alias, rutas relativas.
            if (!fw.pathAlias) expect(f.content, `${where}: ${f.path}`).not.toContain('"@/');
          }
          expect(new Set(element.dirs?.map((d) => d.path)).size).toBe(element.dirs?.length ?? 0);
        }
  });
});

describe("nombres", () => {
  const feature = builtinArchitectures.find((a) => a.id === "fsd")!.elements!.find((e) => e.id === "feature")!;
  const slice = builtinArchitectures.find((a) => a.id === "vertical-slice")!.elements![0]!;

  test("kebab-case, y en vertical slice <área>/<slice>", () => {
    expect(validateElementName("payments", feature)).toBeUndefined();
    expect(validateElementName("user-profile2", feature)).toBeUndefined();
    for (const bad of ["", "Payments", "user_profile", "2fa", "a--b", "a-", "a/b", "../x"])
      expect(validateElementName(bad, feature), bad).toBeDefined();
    expect(validateElementName("users/delete-user", slice)).toBeUndefined();
    expect(validateElementName("delete-user", slice)).toBeDefined();
    expect(validateElementName("users/../x", slice)).toBeDefined();
  });

  test("en Vue, los componentes necesitan dos palabras; los nombres no tapan globales", () => {
    const atom = builtinArchitectures.find((a) => a.id === "atomic")!.elements!.find((e) => e.id === "atom")!;
    expect(validateElementName("button", atom, "vue")).toContain("base-button");
    expect(validateElementName("base-button", atom, "vue")).toBeUndefined();
    expect(validateElementName("button", atom, "react")).toBeUndefined();
    const resource = builtinArchitectures.find((a) => a.id === "clean")!.elements![0]!;
    for (const global of ["map", "date", "promise", "event"])
      expect(validateElementName(global, resource), global).toContain("global");
    expect(validateElementName("payment", resource)).toBeUndefined();
    // Las features solo usan el nombre en rutas y textos: "date" es válido.
    expect(validateElementName("date", feature)).toBeUndefined();
  });

  test("variables derivadas del nombre", () => {
    expect(nameVars("user-profiles", "shop")).toEqual({ name: "user-profiles", Name: "UserProfiles", nameCamel: "userProfiles", projectName: "shop" });
    expect(nameVars("users/delete-user", "shop")).toMatchObject({ name: "users/delete-user", Name: "DeleteUser" });
  });
});

describe("orden de imports", () => {
  test("como Biome: paquetes, alias y rutas relativas (las más lejanas antes)", () => {
    const src = [
      "// comentario",
      'import type { A } from "../ports/in/a";',
      'import type { B } from "../../domain/model/b";',
      'import { x } from "@/lib/x";',
      'import { Module } from "@nestjs/common";',
      "",
      "export {};",
    ].join("\n");
    expect(sortImports(src).split("\n").slice(1, 5)).toEqual([
      'import { Module } from "@nestjs/common";',
      'import { x } from "@/lib/x";',
      'import type { B } from "../../domain/model/b";',
      'import type { A } from "../ports/in/a";',
    ]);
  });
});

test("con Biome, el <script> de .svelte y .vue va sin sangría", () => {
  expect(unindentScript('<script lang="ts">\n  let a = 1;\n\n  let b = 2;\n</script>\n\n<div>\n  {a}\n</div>\n')).toBe(
    '<script lang="ts">\nlet a = 1;\n\nlet b = 2;\n</script>\n\n<div>\n  {a}\n</div>\n',
  );
});

describe("registro en AppModule (NestJS)", () => {
  const line = 'import { BillingModule } from "./modules/billing/billing.module";';
  const base = 'import { Module } from "@nestjs/common";\nimport { HealthController } from "./health.controller";\n';

  test("sin imports, con imports en una línea y con imports en varias líneas", () => {
    expect(registerNestModule(`${base}\n@Module({ controllers: [HealthController] })\nexport class AppModule {}\n`, "BillingModule", line)).toBe(
      `${base}${line}\n\n@Module({ imports: [BillingModule], controllers: [HealthController] })\nexport class AppModule {}\n`,
    );
    const users = 'import { UsersModule } from "./modules/users/users.module";\n';
    expect(registerNestModule(`${base}${users}\n@Module({ imports: [UsersModule], controllers: [HealthController] })\n`, "BillingModule", line)).toBe(
      // El import va ordenado por ruta: billing antes que users.
      `${base}${line}\n${users}\n@Module({ imports: [UsersModule, BillingModule], controllers: [HealthController] })\n`,
    );
    const multi = `${base}\n@Module({\n  imports: [\n    UsersModule,\n    AuthModule,\n  ],\n  controllers: [HealthController],\n})\n`;
    expect(registerNestModule(multi, "BillingModule", line)).toContain("  imports: [\n    UsersModule,\n    AuthModule,\n    BillingModule,\n  ],");
    const prettier = `${base}\n@Module({\n  controllers: [HealthController],\n})\n`;
    expect(registerNestModule(prettier, "BillingModule", line)).toContain("@Module({\n  imports: [BillingModule],\n  controllers: [HealthController],\n})");
    expect(registerNestModule(`${base}\n@Module({})\nexport class AppModule {}\n`, "BillingModule", line)).toContain("@Module({ imports: [BillingModule] })");
  });

  test("si la línea del decorador supera 100 columnas, la parte como el formateador", () => {
    const users = 'import { UsersModule } from "./modules/users/users.module";\n';
    const source = `${base}${users}\n@Module({ imports: [UsersModule, UserProfilesModule], controllers: [HealthController] })\n`;
    expect(registerNestModule(source, "BillingModule", line)).toContain(
      "@Module({\n  imports: [UsersModule, UserProfilesModule, BillingModule],\n  controllers: [HealthController],\n})\n",
    );
  });

  test("ya registrado: sin cambios; archivo irreconocible: undefined", () => {
    const done = `${base}${line}\n@Module({ imports: [BillingModule] })\n`;
    expect(registerNestModule(done, "BillingModule", line)).toBe(done);
    expect(registerNestModule("export const x = 1;\n", "BillingModule", line)).toBeUndefined();
  });
});

describe("cabinet add en proyectos generados", () => {
  test("añade un slice de FSD y falla, sin tocar nada, si ya existe", async () => {
    const root = await project({ framework: "react", arch: "fsd" });
    const { plan } = await add(root, "feature", "payments");
    expect(plan.path).toBe("src/features/payments");
    for (const p of ["src/features/payments/index.ts", "src/features/payments/README.md", "src/features/payments/ui/README.md"])
      expect(existsSync(join(root, p)), p).toBe(true);
    expect(readFileSync(join(root, "src/features/payments/index.ts"), "utf8")).toContain("export {};");
    await expect(add(root, "feature", "payments")).rejects.toThrow("ya existe");
  });

  test("busca cabinet.json en las carpetas superiores y falla fuera de un proyecto", async () => {
    const root = await project({ framework: "hono", arch: "ddd" });
    const { plan } = await add(root, "context", "billing", { cwd: join(root, "src/shared") });
    expect(plan.path).toBe("src/contexts/billing");
    expect(existsSync(join(root, "src/contexts/billing/domain/aggregates/README.md"))).toBe(true);
    await expect(findProject(tmp())).rejects.toThrow("cabinet.json");
  });

  test("NestJS: crea el módulo con imports relativos y lo registra en AppModule", async () => {
    const root = await project({ framework: "nestjs", arch: "nest-modular", examples: true });
    const result = await add(root, "module", "user-profiles");
    expect(result.nestRegistered).toBe(true);
    const appModule = readFileSync(join(root, "src/app.module.ts"), "utf8");
    expect(appModule).toContain('import { UserProfilesModule } from "./modules/user-profiles/user-profiles.module";');
    expect(appModule).toContain("imports: [UsersModule, UserProfilesModule]");
    const controller = readFileSync(join(root, "src/modules/user-profiles/user-profiles.controller.ts"), "utf8");
    expect(controller).toContain('import { UserProfilesService } from "./user-profiles.service";');
    expect(controller).toContain('@Controller("user-profiles")');
  });

  test("NestJS: si no reconoce AppModule, crea el módulo y avisa", async () => {
    const root = await project({ framework: "nestjs", arch: "nest-modular" });
    writeFileSync(join(root, "src/app.module.ts"), "// personalizado\n");
    const result = await add(root, "module", "billing");
    expect(result.nestRegistered).toBe(false);
    expect(existsSync(join(root, "src/modules/billing/billing.module.ts"))).toBe(true);
    expect(readFileSync(join(root, "src/app.module.ts"), "utf8")).toBe("// personalizado\n");
  });

  test("monorepo: elige la app por el elemento, por --app o por la carpeta actual", async () => {
    const root = await project({
      framework: "monorepo", arch: "monorepo-basic",
      web: { framework: "react", arch: "feature-based" }, api: { framework: "express", arch: "vertical-slice" },
    });
    expect((await add(root, "package", "utils")).plan.path).toBe("packages/utils");
    expect(JSON.parse(readFileSync(join(root, "packages/utils/package.json"), "utf8")).name).toBe("app-utils");
    expect((await add(root, "feature", "payments")).plan.path).toBe("apps/web/src/features/payments");
    expect((await add(root, "slice", "orders/create-order", { app: "api" })).plan.path).toBe("apps/api/src/features/orders/create-order");
    await expect(add(root, "slice", "orders/x", { app: "web" })).rejects.toThrow("feature (apps/web)");
    await expect(add(root, "feature", "x", { app: "mobile" })).rejects.toThrow("web, api");
    expect(currentApp(root, join(root, "apps/web/src"))).toBe("web");
    expect(currentApp(root, join(root, "packages"))).toBeUndefined();
  });

  test("monorepo: si el elemento existe en web y api, se elige por la carpeta actual o --app", async () => {
    const root = await project({
      framework: "monorepo", arch: "monorepo-basic",
      web: { framework: "react", arch: "feature-based" }, api: { framework: "nestjs", arch: "nest-modular" },
    });
    // Arquitectura de usuario con "feature" también en backend, para forzar la ambigüedad.
    const { file } = await findProject(root);
    const targets = projectTargets(registry, file);
    targets[2] = { ...targets[2]!, arch: { ...targets[2]!.arch, elements: [{ id: "feature", description: "x", path: "f/{{name}}" }] } };
    expect(resolveElement(targets, "feature")).toHaveLength(2);
    expect(resolveElement(targets, "feature", { cwdApp: "api" })[0]!.target.app).toBe("api");
    expect(resolveElement(targets, "feature", { app: "web" })[0]!.target.app).toBe("web");
  });

  test("--app fuera de un monorepo es un error", async () => {
    const root = await project({ framework: "react", arch: "fsd" });
    await expect(add(root, "feature", "x", { app: "web" })).rejects.toThrow("monorepo");
  });

  test("recurso en Clean: un archivo por capa, conectado respetando las capas", async () => {
    const root = await project({ framework: "node", arch: "clean" });
    const { plan } = await add(root, "resource", "payment");
    expect(plan.path).toBeUndefined();
    expect(plan.files.map((f) => f.path).sort()).toEqual([
      "src/application/use-cases/get-payment.ts",
      "src/domain/entities/payment.ts",
      "src/domain/repositories/payment-repository.ts",
      "src/infrastructure/repositories/in-memory-payment-repository.ts",
      "src/interfaces/http/controllers/payment.controller.ts",
    ]);
    // Node sin framework: rutas relativas con extensión .ts.
    const useCase = readFileSync(join(root, "src/application/use-cases/get-payment.ts"), "utf8");
    expect(useCase).toContain('import type { Payment } from "../../domain/entities/payment.ts";');
    expect(useCase).toContain("export class GetPayment {");
    await expect(add(root, "resource", "payment")).rejects.toThrow("ya existe");
  });

  test("Atomic: un componente en el formato de cada framework", async () => {
    for (const [framework, file, index] of [
      ["react", "Button.tsx", 'export { Button } from "./Button";'],
      ["svelte", "Button.svelte", 'export { default as Button } from "./Button.svelte";'],
    ] as const) {
      const root = await project({ framework, arch: "atomic" });
      const { plan } = await add(root, "atom", "button");
      expect(plan.path).toBe("src/components/atoms/Button");
      expect(plan.files.map((f) => f.path).sort()).toEqual([`src/components/atoms/Button/${file}`, "src/components/atoms/Button/index.ts"]);
      expect(readFileSync(join(root, "src/components/atoms/Button/index.ts"), "utf8").trim()).toBe(index);
    }
    const vue = await project({ framework: "vue", arch: "atomic" });
    await expect(add(vue, "atom", "button")).rejects.toThrow("base-button");
    expect((await add(vue, "molecule", "search-box")).plan.files.map((f) => f.path)).toContain("src/components/molecules/SearchBox/SearchBox.vue");
  });

  test("ARCHITECTURE.md explica qué se puede añadir", async () => {
    const root = await project({ framework: "react", arch: "fsd" });
    const doc = readFileSync(join(root, "ARCHITECTURE.md"), "utf8");
    expect(doc).toContain("## Añadir elementos");
    expect(doc).toContain("`cabinet add feature <nombre>`");
    const layered = readFileSync(join(await project({ framework: "hono", arch: "layered" }), "ARCHITECTURE.md"), "utf8");
    expect(layered).toContain("`cabinet add resource <nombre>`");
  });
});

describe("plantillas de usuario con elementos", () => {
  const tpl = (elements: unknown[]) => ({
    id: "mia", name: "Mía", description: "x", appliesTo: ["backend"], tree: [{ path: "core", description: "x" }], elements,
  });

  test("se validan y se pueden añadir", async () => {
    const result = validateTemplate(tpl([{ id: "module", description: "Módulo", path: "modules/{{name}}", dirs: [{ path: "api", description: "x" }], files: [{ path: "index.ts", content: "// {{Name}}\n" }] }]), "/x/mia.json");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const reg = new Registry(builtinFrameworks, [...builtinArchitectures, result.arch!]);
    const plan = buildAddPlan(
      { target: { prefix: "", fw: reg.framework("hono"), arch: result.arch! }, element: result.arch!.elements![0]! },
      "billing", { name: "x", pm: "bun" }, "/x",
    );
    expect(plan.files.map((f) => f.path)).toEqual(["src/modules/billing/README.md", "src/modules/billing/api/README.md", "src/modules/billing/index.ts"]);
    expect(plan.files.at(-1)!.content).toBe("// Billing\n");
  });

  test("rechazan rutas sin {{name}} o que salen del proyecto", () => {
    expect(validateTemplate(tpl([{ id: "m", description: "x", path: "modules/fijo" }]), "/x").ok).toBe(false);
    expect(validateTemplate(tpl([{ id: "m", description: "x", path: "../{{name}}" }]), "/x").ok).toBe(false);
  });
});

describe("autocompletado de add", () => {
  test("sugiere los elementos del proyecto de la carpeta actual y las opciones", async () => {
    const root = await project({ framework: "react", arch: "fsd" });
    mkdirSync(join(root, "src/deep"), { recursive: true });
    const values = (words: string[], current = "", cwd = root) =>
      (complete(registry, words, current, cwd) as { value: string }[]).map((c) => c.value);
    expect(values(["add"])).toEqual(["page", "widget", "feature", "entity"]);
    expect(values(["add"], "f", join(root, "src/deep"))).toEqual(["feature"]);
    expect(values(["add", "feature"])).toEqual([]);
    expect(values(["add"], "--")).toEqual(["--app", "--dry-run", "--yes", "--help"]);
    expect(values(["add", "--app"])).toEqual(["web", "api"]);
    expect(values(["add"], "", tmp())).toEqual([]);
  });
});
