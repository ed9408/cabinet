import { dedent } from "../core/render";
import type { DirNode, ElementSpec } from "../core/types";
import type { Text } from "../i18n";

/**
 * Elementos que `cabinet add` añade a cada arquitectura interna: la estructura de un slice (carpetas
 * con README) y su API pública (`index.ts`). Reglas para escribirlos (lo comprueban los tests):
 * - Lo generado cumple las reglas de dependencias de la arquitectura (src/catalog/rules.ts).
 * - Imports entre archivos como "@/ruta" (relativa a srcDir, sin extensión): se adaptan al framework.
 * - Código ya formateado como lo dejan Biome y Prettier, para que `lint` pase sin `format`.
 */

const dir = (path: string, es: string, en: string): DirNode => ({ path, description: { es, en } });

/** `index.ts` vacío que hace de API pública del slice. */
const publicApi = (es: string, en: string) => ({
  path: "index.ts",
  content: { es: `// ${es}\nexport {};\n`, en: `// ${en}\nexport {};\n` } satisfies Text,
});
const sliceApi = publicApi(
  'API pública de "{{name}}": exporta aquí solo lo que otras capas pueden usar.',
  'Public API of "{{name}}": export here only what other layers may use.',
);

const ui = dir("ui", "Componentes de UI del slice.", "UI components of the slice.");
const model = dir(
  "model",
  "Estado, tipos y lógica de negocio del slice (stores, selectores).",
  "State, types and business logic of the slice (stores, selectors).",
);
const api = dir("api", "Peticiones a la API que usa el slice.", "API requests used by the slice.");

/** Feature por carpeta (feature-based de frontend, Next y Nuxt). */
const feature = (description: Text, dirs: DirNode[]): ElementSpec => ({
  id: "feature",
  description,
  path: "features/{{name}}",
  dirs,
  files: [sliceApi],
});
const components = dir("components", "Componentes de UI propios de la feature.", "UI components owned by the feature.");

const nestFile = (path: string, content: string) => ({ path, content: dedent(content) });

/** Paquete de un monorepo (packages/<nombre>), con su package.json y su API pública. */
const workspacePackage: ElementSpec = {
  id: "package",
  description: {
    es: "Paquete compartido en `packages/` (con su package.json), utilizable desde las apps.",
    en: "Shared package in `packages/` (with its package.json), usable from the apps.",
  },
  path: "~/packages/{{name}}",
  files: [
    {
      path: "package.json",
      content: dedent(`
        {
          "name": "{{projectName}}-{{name}}",
          "private": true,
          "version": "0.0.0",
          "type": "module",
          "exports": {
            ".": "./src/index.ts"
          }
        }
      `),
    },
    {
      ...publicApi(
        'API pública del paquete "{{projectName}}-{{name}}".',
        'Public API of the "{{projectName}}-{{name}}" package.',
      ),
      path: "src/index.ts",
    },
  ],
};

export const ARCHITECTURE_ELEMENTS: Record<string, ElementSpec[]> = {
  // ── Frontend ──────────────────────────────────────────────────────────────
  fsd: [
    {
      id: "page",
      description: { es: "Página completa en `pages/`.", en: "Full page in `pages/`." },
      path: "pages/{{name}}",
      dirs: [ui],
      files: [sliceApi],
    },
    {
      id: "widget",
      description: { es: "Bloque de UI autónomo en `widgets/`.", en: "Self-contained UI block in `widgets/`." },
      path: "widgets/{{name}}",
      dirs: [ui, model],
      files: [sliceApi],
    },
    {
      id: "feature",
      description: {
        es: "Interacción del usuario con valor de negocio en `features/`.",
        en: "User interaction with business value in `features/`.",
      },
      path: "features/{{name}}",
      dirs: [ui, model, api],
      files: [sliceApi],
    },
    {
      id: "entity",
      description: { es: "Entidad de negocio en `entities/`.", en: "Business entity in `entities/`." },
      path: "entities/{{name}}",
      dirs: [ui, model, api],
      files: [sliceApi],
    },
  ],
  "feature-based": [
    feature({ es: "Funcionalidad de negocio en `features/`.", en: "Business feature in `features/`." }, [
      components,
      dir("state", "Estado local de la feature (store, hooks o composables).", "Feature-local state (store, hooks or composables)."),
      dir("api", "Llamadas a la API que solo usa esta feature.", "API calls used only by this feature."),
      dir("types", "Tipos y contratos de la feature.", "Types and contracts of the feature."),
    ]),
  ],

  // ── Backend ───────────────────────────────────────────────────────────────
  ddd: [
    {
      id: "context",
      description: {
        es: "Bounded context en `contexts/` con sus capas de dominio, aplicación, infraestructura y presentación.",
        en: "Bounded context in `contexts/` with its domain, application, infrastructure and presentation layers.",
      },
      path: "contexts/{{name}}",
      dirs: [
        dir("domain/aggregates", "Agregados y su raíz: garantizan las invariantes del contexto.", "Aggregates and their root: enforce the context's invariants."),
        dir("domain/value-objects", "Value objects inmutables.", "Immutable value objects."),
        dir("domain/events", "Eventos de dominio emitidos por los agregados.", "Domain events raised by the aggregates."),
        dir("domain/repositories", "Interfaces de repositorio por agregado.", "Repository interfaces per aggregate."),
        dir("application/commands", "Comandos y sus handlers (operaciones que cambian estado).", "Commands and their handlers (state-changing operations)."),
        dir("application/queries", "Consultas y sus handlers (lectura).", "Queries and their handlers (reads)."),
        dir("infrastructure/persistence", "Implementación de repositorios y mapeo a la base de datos.", "Repository implementations and database mapping."),
        dir("presentation/http", "Controladores HTTP del contexto.", "HTTP controllers of the context."),
      ],
      files: [
        publicApi(
          'API pública del contexto "{{name}}": lo que el punto de entrada necesita para montarlo (rutas HTTP, suscripciones). Los demás contextos no la importan: se comunican con eventos o `shared`.',
          'Public API of the "{{name}}" context: what the entry point needs to mount it (HTTP routes, subscriptions). Other contexts do not import it: they communicate through events or `shared`.',
        ),
      ],
    },
  ],
  "vertical-slice": [
    {
      id: "slice",
      description: {
        es: "Caso de uso autocontenido en `features/<área>/<slice>` (p. ej. `users/delete-user`).",
        en: "Self-contained use case in `features/<area>/<slice>` (e.g. `users/delete-user`).",
      },
      path: "features/{{name}}",
      segments: 2,
      files: [
        publicApi(
          'Slice "{{name}}": endpoint, validación, handler y acceso a datos. Exporta aquí el endpoint para montarlo en el router.',
          'Slice "{{name}}": endpoint, validation, handler and data access. Export the endpoint here to mount it in the router.',
        ),
      ],
    },
  ],
  "nest-modular": [
    {
      id: "module",
      description: {
        es: "Módulo de NestJS en `modules/` (módulo, controlador y servicio), registrado en AppModule.",
        en: "NestJS module in `modules/` (module, controller and service), registered in AppModule.",
      },
      path: "modules/{{name}}",
      nestModule: true,
      dirs: [
        dir("dto", "DTOs de entrada/salida con validación.", "Input/output DTOs with validation."),
        dir("entities", "Entidades persistidas del módulo.", "Persisted entities of the module."),
      ],
      files: [
        nestFile("{{name}}.service.ts", `
          import { Injectable } from "@nestjs/common";

          @Injectable()
          export class {{Name}}Service {
            findAll(): unknown[] {
              return [];
            }
          }
        `),
        nestFile("{{name}}.controller.ts", `
          import { Controller, Get } from "@nestjs/common";
          import { {{Name}}Service } from "@/modules/{{name}}/{{name}}.service";

          @Controller("{{name}}")
          export class {{Name}}Controller {
            constructor(private readonly {{nameCamel}}: {{Name}}Service) {}

            @Get()
            findAll() {
              return this.{{nameCamel}}.findAll();
            }
          }
        `),
        nestFile("{{name}}.module.ts", `
          import { Module } from "@nestjs/common";
          import { {{Name}}Controller } from "@/modules/{{name}}/{{name}}.controller";
          import { {{Name}}Service } from "@/modules/{{name}}/{{name}}.service";

          @Module({ controllers: [{{Name}}Controller], providers: [{{Name}}Service] })
          export class {{Name}}Module {}
        `),
      ],
    },
  ],

  // ── Full stack ────────────────────────────────────────────────────────────
  "next-feature-based": [
    feature({ es: "Funcionalidad de negocio en `features/`.", en: "Business feature in `features/`." }, [
      dir("components", "Componentes (server y client) de la feature.", "Feature components (server and client)."),
      dir("actions", "Server Actions de la feature.", "Server Actions of the feature."),
      dir("queries", "Lecturas de datos de la feature (usadas desde Server Components).", "Data reads of the feature (used from Server Components)."),
    ]),
  ],
  "nuxt-feature-based": [
    feature({ es: "Funcionalidad de negocio en `app/features/`.", en: "Business feature in `app/features/`." }, [
      components,
      dir("composables", "Estado y lógica de la feature.", "State and logic of the feature."),
    ]),
  ],
  "nuxt-layers": [
    {
      id: "layer",
      description: {
        es: "Capa de Nuxt en `layers/` (páginas, componentes y API propios); Nuxt la registra automáticamente.",
        en: "Nuxt layer in `layers/` (its own pages, components and API); Nuxt registers it automatically.",
      },
      path: "~/layers/{{name}}",
      dirs: [
        dir("app/pages", "Páginas de la capa.", "Pages of the layer."),
        dir("app/components", "Componentes de la capa.", "Components of the layer."),
        dir("server/api", "Endpoints de API de la capa.", "API endpoints of the layer."),
      ],
      files: [{ path: "nuxt.config.ts", content: "export default defineNuxtConfig({});\n" }],
    },
  ],
  "monorepo-basic": [workspacePackage],
  "monorepo-packages": [workspacePackage],
};
