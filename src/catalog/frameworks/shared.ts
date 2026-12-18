import { dedent } from "../../core/render";
import { t } from "../../i18n";
import type { Context, FileEntry } from "../../core/types";

export const run = (ctx: Context, script: string) => `${ctx.pm} run ${script}`;

export const gitignore = (extra: string[] = []): FileEntry => ({
  path: ".gitignore",
  content: ["node_modules", "dist", ".env", ".env.*.local", "*.log", ".DS_Store", ...extra].join("\n") + "\n",
});

export const readme = (ctx: Context, frameworkName: string, scripts: string[] = ["dev", "build"]): FileEntry => ({
  path: "README.md",
  content: dedent(`
    # ${ctx.packageName}

    ${t.readmeIntro(frameworkName).replace("\n", "\n    ")}

    ## ${t.readmeUsage}

    \`\`\`bash
    ${ctx.pm} install
    ${scripts.map((s) => run(ctx, s)).join("\n    ")}
    \`\`\`
  `),
});

/** tsconfig estándar para proyectos con bundler (Vite, Bun). */
export const bundlerTsconfig = (extra: Record<string, unknown> = {}, include = ["src"]) => ({
  compilerOptions: {
    target: "ES2022",
    lib: ["ES2022", "DOM", "DOM.Iterable"],
    module: "ESNext",
    moduleResolution: "bundler",
    strict: true,
    skipLibCheck: true,
    noEmit: true,
    isolatedModules: true,
    // Alias @/ → src/ (Vite lo resuelve con resolve.alias en vite.config.ts).
    paths: { "@/*": ["./src/*"] },
    ...extra,
  },
  include,
});

/** vite.config.ts con el plugin del framework (si lo hay) y el alias @/ → src/. */
export const viteConfig = (pluginImport?: string, plugin?: string): FileEntry => ({
  path: "vite.config.ts",
  content: [
    'import { fileURLToPath, URL } from "node:url";',
    'import { defineConfig } from "vite";',
    ...(pluginImport ? [pluginImport] : []),
    "",
    "export default defineConfig({",
    ...(plugin ? [`  plugins: [${plugin}],`] : []),
    '  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },',
    "});",
    "",
  ].join("\n"),
});
