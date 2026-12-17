import { t, tr } from "../i18n";
import type { Architecture, Context, DependencyRule } from "./types";

export const RULES_CONFIG = ".dependency-cruiser.json";
export const RULES_SCRIPT = "check:architecture";
export const DEPCRUISE_VERSION = "^18.0.0";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Convierte un fragmento de regla (relativo a srcDir, o a la raíz con `~/`) en la expresión regular
 * sobre las rutas que ve dependency-cruiser (relativas a la carpeta del proyecto): "domain/" → "^src/domain/".
 */
export function rulePattern(fragment: string, srcDir: string): string {
  if (fragment.startsWith("~/")) return `^${fragment.slice(2)}`;
  return `^${srcDir === "." ? "" : `${escape(srcDir)}/`}${fragment}`;
}

/** Carpetas que analiza dependency-cruiser: la de código y las de la raíz que use la arquitectura. */
export function scanDirs(srcDir: string, layerPaths: string[]): string[] {
  const dirs = new Set<string>();
  if (srcDir !== ".") dirs.add(srcDir);
  for (const p of layerPaths) dirs.add(p.split("/")[0]!);
  return [...dirs];
}

/** Contenido de .dependency-cruiser.json para una arquitectura. */
export function rulesConfig(rules: DependencyRule[], srcDir: string, hasTsconfig: boolean): object {
  return {
    $schema: "https://raw.githubusercontent.com/sverweij/dependency-cruiser/main/src/schema/configuration.schema.json",
    forbidden: [
      ...rules.map((rule) => ({
        name: rule.name,
        comment: tr(rule.description),
        severity: rule.severity ?? "error",
        from: { path: rulePattern(rule.from, srcDir) },
        to: {
          path: rulePattern(rule.to, srcDir),
          ...(rule.toNot && { pathNot: rulePattern(rule.toNot, srcDir) }),
        },
      })),
      { name: "sin-ciclos", comment: t.ruleNoCycles, severity: "warn", from: {}, to: { circular: true } },
    ],
    options: {
      doNotFollow: { path: "node_modules" },
      // Las dependencias que solo son de tipos también cuentan para la arquitectura.
      tsPreCompilationDeps: true,
      // Con el tsconfig, dependency-cruiser resuelve el alias @/ como el resto de herramientas.
      ...(hasTsconfig && { tsConfig: { fileName: "tsconfig.json" } }),
    },
  };
}

/** Comando que ejecuta un script en todas las apps y paquetes de un monorepo. */
export function workspaceRun(ctx: Context, script: string): string {
  return {
    // Filtros por ruta: con "*" Bun también incluiría la raíz y el script se llamaría a sí mismo.
    bun: `bun run --filter './apps/*' --filter './packages/*' ${script}`,
    npm: `npm run ${script} --workspaces --if-present`,
    pnpm: `pnpm -r --if-present ${script}`,
  }[ctx.pm];
}

/** Script de la raíz de un monorepo: sus reglas (entre apps y paquetes) y luego las de cada app. */
export function workspaceRulesCommand(ctx: Context, dirs: string[]): string {
  return `depcruise ${dirs.join(" ")} --config ${RULES_CONFIG} && ${workspaceRun(ctx, RULES_SCRIPT)}`;
}

/** Añade el script y las dependencias necesarias a un package.json generado. */
export function withRulesScript(packageJson: string, command: string): string {
  const pkg = JSON.parse(packageJson);
  pkg.scripts = { ...pkg.scripts, [RULES_SCRIPT]: command };
  pkg.devDependencies = {
    ...pkg.devDependencies,
    "dependency-cruiser": DEPCRUISE_VERSION,
    // dependency-cruiser necesita TypeScript para analizar .ts (y no es compatible con TS 7.0).
    typescript: pkg.devDependencies?.typescript ?? "^6.0.0",
  };
  return JSON.stringify(pkg, null, 2) + "\n";
}

/** Sección "Reglas de dependencias" de ARCHITECTURE.md. */
export function rulesDocSection(arch: Architecture, ctx: Context): string[] {
  const rows = (arch.rules ?? []).map((rule) => `| \`${rule.name}\` | ${tr(rule.description).replace(/\|/g, "\\|")} |`);
  return [
    `## ${t.archDocRulesTitle}`,
    "",
    t.archDocRulesIntro(`${ctx.pm} run ${RULES_SCRIPT}`),
    "",
    ...(rows.length ? [] : [t.rulesNone, ""]),
    `| ${t.archDocRule} | ${t.archDocRuleForbids} |`,
    "| --- | --- |",
    ...rows,
    `| \`sin-ciclos\` | ${t.ruleNoCycles} |`,
    "",
    t.archDocRulesEdit(RULES_CONFIG),
    "",
  ];
}

/** Valida que los fragmentos de una regla sean expresiones regulares correctas (plantillas de usuario). */
export function invalidRulePatterns(rule: DependencyRule): string[] {
  return [rule.from, rule.to, rule.toNot].filter((p): p is string => {
    if (p === undefined) return false;
    try {
      new RegExp(rulePattern(p, "src").replace(/\$\d/g, "x"));
      return false;
    } catch {
      return true;
    }
  });
}
