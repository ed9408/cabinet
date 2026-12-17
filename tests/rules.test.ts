import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { builtinArchitectures, builtinFrameworks } from "../src/catalog";
import { rulePattern, scanDirs, workspaceRulesCommand, invalidRulePatterns } from "../src/core/dependency-rules";
import { buildPlan, writePlan } from "../src/core/generator";
import { Registry } from "../src/core/registry";
import type { GenerateOptions } from "../src/core/types";
import { exampleTemplate, validateTemplate } from "../src/core/user-templates";
import { setLang } from "../src/i18n";

setLang("es");
const registry = new Registry(builtinFrameworks, builtinArchitectures);

describe("traducción de reglas a dependency-cruiser", () => {
  test("rutas relativas a srcDir o a la raíz", () => {
    expect(rulePattern("domain/", "src")).toBe("^src/domain/");
    expect(rulePattern("features/([^/]+)/", "app")).toBe("^app/features/([^/]+)/");
    expect(rulePattern("~/server/", "app")).toBe("^server/");
    expect(rulePattern("apps/", ".")).toBe("^apps/");
  });

  test("carpetas analizadas", () => {
    expect(scanDirs("src", ["src/domain", "src/application"])).toEqual(["src"]);
    expect(scanDirs("app", ["app/pages", "server/api", "shared/types"])).toEqual(["app", "server", "shared"]);
    expect(scanDirs(".", ["apps", "packages/shared"])).toEqual(["apps", "packages"]);
  });

  test("el monorepo comprueba la raíz y luego cada app, sin llamarse a sí mismo", () => {
    const ctx = { projectName: "m", packageName: "m", pm: "bun" as const };
    expect(workspaceRulesCommand(ctx, ["apps", "packages"])).toBe(
      "depcruise apps packages --config .dependency-cruiser.json && bun run --filter './apps/*' --filter './packages/*' check:architecture",
    );
    expect(workspaceRulesCommand({ ...ctx, pm: "npm" }, ["apps"])).toContain("--workspaces --if-present");
  });

  test("todas las arquitecturas internas tienen reglas con expresiones válidas", () => {
    for (const arch of builtinArchitectures) {
      expect(arch.rules?.length ?? 0).toBeGreaterThan(0);
      for (const rule of arch.rules!) expect(invalidRulePatterns(rule)).toEqual([]);
    }
  });
});

describe("generación", () => {
  const plan = (opts: Partial<GenerateOptions> = {}) =>
    buildPlan(registry, { name: "app", framework: "hono", arch: "hexagonal", pm: "bun", ...opts });
  const file = (p: ReturnType<typeof plan>, path: string) => p.files.find((f) => f.path === path)?.content;

  test("por defecto: configuración, script, dependencias y documentación", () => {
    const p = plan();
    const pkg = JSON.parse(file(p, "package.json")!);
    expect(pkg.scripts["check:architecture"]).toBe("depcruise src --config .dependency-cruiser.json");
    expect(pkg.devDependencies["dependency-cruiser"]).toBeDefined();
    const cfg = JSON.parse(file(p, ".dependency-cruiser.json")!);
    expect(cfg.forbidden.map((r: { name: string }) => r.name)).toContain("domain-independiente");
    expect(cfg.options.tsConfig).toEqual({ fileName: "tsconfig.json" }); // para resolver @/
    expect(file(p, "ARCHITECTURE.md")).toContain("## Reglas de dependencias");
  });

  test("--no-rules no genera nada de esto", () => {
    const p = plan({ rules: false });
    expect(file(p, ".dependency-cruiser.json")).toBeUndefined();
    expect(JSON.parse(file(p, "package.json")!).scripts["check:architecture"]).toBeUndefined();
    expect(file(p, "ARCHITECTURE.md")).not.toContain("## Reglas de dependencias");
  });

  test("una plantilla de usuario puede definir reglas; las expresiones inválidas se rechazan", () => {
    const tpl = { ...exampleTemplate("mia"), rules: [{ name: "core-puro", description: "x", from: "core/", to: "adapters/" }] };
    expect(validateTemplate(tpl, "x").ok).toBe(true);
    const bad = validateTemplate({ ...tpl, rules: [{ name: "mala", description: "x", from: "core/(", to: "adapters/" }] }, "x");
    expect(bad.ok).toBe(false);
  });
});

// Comprobación real con dependency-cruiser: cada regla detecta lo prohibido y deja pasar lo permitido.
// Los archivos de prueba son .js: las reglas solo miran rutas, y así no hace falta TypeScript 6
// (dependency-cruiser no es compatible con TypeScript 7.0, que usa este repositorio).
const DEPCRUISE = join(import.meta.dir, "../node_modules/dependency-cruiser/bin/dependency-cruiser.mjs");
const CASES: [string, string, string, string, string][] = [
  ["fsd", "react", "src/shared/lib/a.js", "src/features/auth/x.js", "fsd-shared"],
  ["fsd", "react", "src/features/auth/a.js", "src/entities/user/x.js", "ok"],
  ["fsd", "react", "src/features/auth/a.js", "src/features/cart/x.js", "fsd-slices-aislados"],
  ["fsd", "react", "src/features/auth/a.js", "src/features/auth/model/x.js", "ok"],
  ["fsd", "react", "src/entities/user/a.js", "src/features/auth/x.js", "fsd-entities"],
  ["fsd", "react", "src/pages/home/a.js", "src/app/x.js", "fsd-pages"],
  ["fsd", "react", "src/widgets/header/a.js", "src/widgets/footer/x.js", "fsd-slices-aislados"],
  ["atomic", "vue", "src/components/atoms/a.js", "src/components/molecules/x.js", "atomic-atoms"],
  ["atomic", "vue", "src/components/molecules/a.js", "src/components/atoms/x.js", "ok"],
  ["atomic", "vue", "src/services/a.js", "src/components/atoms/x.js", "atomic-logica-sin-ui"],
  ["feature-based", "svelte", "src/features/auth/components/a.js", "src/features/cart/api/x.js", "features-aisladas"],
  ["feature-based", "svelte", "src/features/auth/components/a.js", "src/shared/utils/x.js", "ok"],
  ["feature-based", "svelte", "src/shared/utils/a.js", "src/features/auth/x.js", "shared-independiente"],
  ["clean-frontend", "react", "src/domain/entities/a.js", "src/infrastructure/api/x.js", "domain-independiente"],
  ["clean-frontend", "react", "src/presentation/components/a.js", "src/application/use-cases/x.js", "ok"],
  ["clean-frontend", "react", "src/presentation/components/a.js", "src/infrastructure/api/x.js", "presentation-sin-infrastructure"],
  ["layered", "express", "src/controllers/a.js", "src/repositories/x.js", "controllers-via-services"],
  ["layered", "express", "src/controllers/a.js", "src/services/x.js", "ok"],
  ["layered", "express", "src/models/a.js", "src/services/x.js", "models-independientes"],
  ["clean", "hono", "src/domain/entities/a.js", "src/infrastructure/database/x.js", "domain-independiente"],
  ["clean", "hono", "src/interfaces/http/controllers/a.js", "src/application/use-cases/x.js", "ok"],
  ["clean", "hono", "src/interfaces/http/controllers/a.js", "src/infrastructure/repositories/x.js", "interfaces-sin-infrastructure"],
  ["hexagonal", "bun", "src/adapters/in/http/a.js", "src/application/ports/in/x.js", "ok"],
  ["hexagonal", "bun", "src/adapters/in/http/a.js", "src/adapters/out/persistence/x.js", "adaptadores-entrada-sin-salida"],
  ["hexagonal", "bun", "src/application/services/a.js", "src/adapters/out/persistence/x.js", "application-sin-adaptadores"],
  ["hexagonal", "bun", "src/domain/model/a.js", "src/application/ports/out/x.js", "domain-independiente"],
  ["ddd", "nestjs", "src/contexts/users/domain/aggregates/a.js", "src/contexts/users/infrastructure/persistence/x.js", "ddd-domain-independiente"],
  ["ddd", "nestjs", "src/contexts/users/application/commands/a.js", "src/contexts/users/domain/aggregates/x.js", "ok"],
  ["ddd", "nestjs", "src/contexts/users/application/commands/a.js", "src/contexts/billing/domain/x.js", "contextos-aislados"],
  ["ddd", "nestjs", "src/shared/domain/a.js", "src/contexts/users/x.js", "shared-sin-contextos"],
  ["vertical-slice", "express", "src/features/users/create-user/a.js", "src/features/users/get-user/x.js", "slices-aislados"],
  ["vertical-slice", "express", "src/features/users/create-user/a.js", "src/features/users/create-user/v.js", "ok"],
  ["nest-modular", "nestjs", "src/common/guards/a.js", "src/modules/users/x.js", "common-sin-modulos"],
  ["nest-modular", "nestjs", "src/modules/users/a.js", "src/common/guards/x.js", "ok"],
  ["next-feature-based", "nextjs", "src/features/auth/actions/a.js", "src/features/billing/x.js", "features-aisladas"],
  ["next-feature-based", "nextjs", "src/components/ui/a.js", "src/features/auth/x.js", "ui-generica"],
  ["next-feature-based", "nextjs", "src/lib/a.js", "src/server/db/x.js", "lib-isomorfica"],
  ["next-clean", "nextjs", "src/application/use-cases/a.js", "src/infrastructure/db/x.js", "application-sin-detalles"],
  ["nuxt-feature-based", "nuxt", "app/features/auth/composables/a.js", "server/services/x.js", "app-sin-server"],
  ["nuxt-feature-based", "nuxt", "server/api/a.js", "shared/types/x.js", "ok"],
  ["nuxt-layers", "nuxt", "layers/auth/app/components/a.js", "layers/base/app/components/x.js", "ok"],
  ["nuxt-layers", "nuxt", "layers/auth/app/components/a.js", "layers/billing/x.js", "capas-aisladas"],
  ["monorepo-basic", "monorepo", "apps/web/src/a.js", "apps/api/src/x.js", "apps-aisladas"],
  ["monorepo-basic", "monorepo", "apps/web/src/a.js", "packages/shared/src/x.js", "ok"],
  ["monorepo-basic", "monorepo", "packages/shared/src/a.js", "apps/web/src/x.js", "packages-sin-apps"],
  ["monorepo-packages", "monorepo", "packages/shared/src/a.js", "packages/ui/x.js", "shared-base"],
];

async function violations(arch: string, framework: string, from: string, to: string) {
  const root = mkdtempSync(join(tmpdir(), "cabinet-rules-"));
  const monorepo = framework === "monorepo"
    ? { web: { framework: "react", arch: "fsd" }, api: { framework: "hono", arch: "clean" } }
    : {};
  await writePlan(buildPlan(registry, { name: "p", framework, arch, pm: "bun", ...monorepo }), root);
  const dir = join(root, "p");
  for (const f of [from, to]) {
    mkdirSync(join(dir, dirname(f)), { recursive: true });
    writeFileSync(join(dir, f), "export const x = 1;\n");
  }
  let rel = relative(dirname(from), to).replace(/\\/g, "/");
  if (!rel.startsWith(".")) rel = `./${rel}`;
  writeFileSync(join(dir, from), `import { x } from "${rel}";\nexport const y = x;\n`);
  const script = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).scripts["check:architecture"];
  const args = script.split(" && ")[0].replace(/^depcruise /, "").split(" ");
  const proc = Bun.spawn(["bun", DEPCRUISE, ...args, "--output-type", "json"], { cwd: dir, stdout: "pipe", stderr: "pipe" });
  const out = JSON.parse((await new Response(proc.stdout).text()) || "{}");
  if (!out.summary?.totalCruised) throw new Error(`dependency-cruiser no analizó nada en ${dir}`);
  return out.summary.violations
    .filter((v: { from: string }) => v.from === from)
    .map((v: { rule: { name: string } }) => v.rule.name);
}

describe("reglas con dependency-cruiser real", () => {
  test.each(CASES)("%s: %s → %s → %s", async (arch, framework, from, to, expected) => {
    expect(await violations(arch, framework, from, to)).toEqual(expected === "ok" ? [] : [expected]);
  });
});
