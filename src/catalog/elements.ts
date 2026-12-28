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

// ── Recursos de las arquitecturas por capas (esqueleto tipado, sin lógica ni rutas HTTP) ──────

/** Archivo con un comentario inicial traducido y el mismo código en los dos idiomas. */
const code = (path: string, es: string, en: string, body: string) => {
  const src = dedent(body);
  return { path, content: { es: `// ${es}\n${src}`, en: `// ${en}\n${src}` } };
};
/** Archivo solo de código (sin comentario). */
const plain = (path: string, body: string) => ({ path, content: dedent(body) });

const entity = (path: string) =>
  plain(path, `
    export interface {{Name}} {
      id: string;
    }
  `);

/** Contrato del repositorio (en el dominio, o puerto de salida en Hexagonal). */
const repositoryContract = (path: string, entityImport: string, withSave = true) =>
  plain(path, `
    import type { {{Name}} } from "${entityImport}";

    export interface {{Name}}Repository {
      findById(id: string): Promise<{{Name}} | undefined>;${withSave ? `
      save(item: {{Name}}): Promise<void>;` : ""}
    }
  `);

/** Implementación en memoria del repositorio (sustitúyela por la base de datos). */
const inMemoryRepository = (path: string, entityImport: string, contractImport: string) =>
  code(
    path,
    "Implementación en memoria: sustitúyela por la de tu base de datos.",
    "In-memory implementation: replace it with your database's.",
    `
    import type { {{Name}} } from "${entityImport}";
    import type { {{Name}}Repository } from "${contractImport}";

    export class InMemory{{Name}}Repository implements {{Name}}Repository {
      private readonly items = new Map<string, {{Name}}>();

      async findById(id: string): Promise<{{Name}} | undefined> {
        return this.items.get(id);
      }

      async save(item: {{Name}}): Promise<void> {
        this.items.set(item.id, item);
      }
    }
  `,
  );

/** Caso de uso "obtener por id", que recibe el repositorio por constructor. */
const getUseCase = (path: string, entityImport: string, contractImport: string, es: string, en: string) =>
  code(
    path,
    es,
    en,
    `
    import type { {{Name}} } from "${entityImport}";
    import type { {{Name}}Repository } from "${contractImport}";

    export class Get{{Name}} {
      private readonly repository: {{Name}}Repository;

      constructor(repository: {{Name}}Repository) {
        this.repository = repository;
      }

      execute(id: string): Promise<{{Name}} | undefined> {
        return this.repository.findById(id);
      }
    }
  `,
  );

const resource = (description: Text, files: ElementSpec["files"]): ElementSpec => ({ id: "resource", description, files });

const layeredResource = resource(
  {
    es: "Recurso repartido por las capas: modelo, repositorio en memoria, servicio y controlador.",
    en: "Resource spread across the layers: model, in-memory repository, service and controller.",
  },
  [
    entity("models/{{name}}.ts"),
    code(
      "repositories/{{name}}.repository.ts",
      "Repositorio en memoria: sustitúyelo por el acceso a tu base de datos.",
      "In-memory repository: replace it with access to your database.",
      `
      import type { {{Name}} } from "@/models/{{name}}";

      const items = new Map<string, {{Name}}>();

      export const {{nameCamel}}Repository = {
        async findById(id: string): Promise<{{Name}} | undefined> {
          return items.get(id);
        },
        async save(item: {{Name}}): Promise<void> {
          items.set(item.id, item);
        },
      };
    `,
    ),
    plain("services/{{name}}.service.ts", `
      import type { {{Name}} } from "@/models/{{name}}";
      import { {{nameCamel}}Repository } from "@/repositories/{{name}}.repository";

      export async function get{{Name}}(id: string): Promise<{{Name}} | undefined> {
        return {{nameCamel}}Repository.findById(id);
      }
    `),
    code(
      "controllers/{{name}}.controller.ts",
      "Conecta estos handlers con las rutas de tu framework (en routes/).",
      "Wire these handlers to your framework's routes (in routes/).",
      `
      import { get{{Name}} } from "@/services/{{name}}.service";

      export const {{nameCamel}}Controller = {
        async getById(id: string) {
          return (await get{{Name}}(id)) ?? null;
        },
      };
    `,
    ),
  ],
);

const cleanResource = resource(
  {
    es: "Recurso repartido por las capas: entidad, contrato del repositorio, caso de uso, repositorio en memoria y controlador.",
    en: "Resource spread across the layers: entity, repository contract, use case, in-memory repository and controller.",
  },
  [
    entity("domain/entities/{{name}}.ts"),
    repositoryContract("domain/repositories/{{name}}-repository.ts", "@/domain/entities/{{name}}"),
    getUseCase(
      "application/use-cases/get-{{name}}.ts",
      "@/domain/entities/{{name}}",
      "@/domain/repositories/{{name}}-repository",
      "Caso de uso: depende del contrato del dominio, nunca de la infraestructura.",
      "Use case: depends on the domain contract, never on the infrastructure.",
    ),
    inMemoryRepository(
      "infrastructure/repositories/in-memory-{{name}}-repository.ts",
      "@/domain/entities/{{name}}",
      "@/domain/repositories/{{name}}-repository",
    ),
    code(
      "interfaces/http/controllers/{{name}}.controller.ts",
      "Créalo en config/ (composition root) con new {{Name}}Controller(new Get{{Name}}(new InMemory{{Name}}Repository())) y conecta getById a tus rutas.",
      "Create it in config/ (composition root) with new {{Name}}Controller(new Get{{Name}}(new InMemory{{Name}}Repository())) and wire getById to your routes.",
      `
      import type { Get{{Name}} } from "@/application/use-cases/get-{{name}}";

      export class {{Name}}Controller {
        private readonly get{{Name}}: Get{{Name}};

        constructor(get{{Name}}: Get{{Name}}) {
          this.get{{Name}} = get{{Name}};
        }

        async getById(id: string) {
          return (await this.get{{Name}}.execute(id)) ?? null;
        }
      }
    `,
    ),
  ],
);

const hexagonalResource = resource(
  {
    es: "Recurso repartido por el hexágono: modelo, puertos de entrada y salida, servicio, adaptador de persistencia en memoria y adaptador HTTP.",
    en: "Resource spread across the hexagon: model, inbound and outbound ports, service, in-memory persistence adapter and HTTP adapter.",
  },
  [
    entity("domain/model/{{name}}.ts"),
    plain("application/ports/in/get-{{name}}-use-case.ts", `
      import type { {{Name}} } from "@/domain/model/{{name}}";

      export interface Get{{Name}}UseCase {
        get{{Name}}(id: string): Promise<{{Name}} | undefined>;
      }
    `),
    repositoryContract("application/ports/out/{{name}}-repository.ts", "@/domain/model/{{name}}"),
    code(
      "application/services/{{name}}-service.ts",
      "Implementa los puertos de entrada usando solo puertos de salida.",
      "Implements the inbound ports using only outbound ports.",
      `
      import type { Get{{Name}}UseCase } from "@/application/ports/in/get-{{name}}-use-case";
      import type { {{Name}}Repository } from "@/application/ports/out/{{name}}-repository";
      import type { {{Name}} } from "@/domain/model/{{name}}";

      export class {{Name}}Service implements Get{{Name}}UseCase {
        private readonly repository: {{Name}}Repository;

        constructor(repository: {{Name}}Repository) {
          this.repository = repository;
        }

        get{{Name}}(id: string): Promise<{{Name}} | undefined> {
          return this.repository.findById(id);
        }
      }
    `,
    ),
    inMemoryRepository(
      "adapters/out/persistence/in-memory-{{name}}-repository.ts",
      "@/domain/model/{{name}}",
      "@/application/ports/out/{{name}}-repository",
    ),
    code(
      "adapters/in/http/{{name}}.http.ts",
      "Adaptador de entrada: créalo en config/ con new {{Name}}HttpAdapter(new {{Name}}Service(new InMemory{{Name}}Repository())) y conecta getById a tus rutas.",
      "Inbound adapter: create it in config/ with new {{Name}}HttpAdapter(new {{Name}}Service(new InMemory{{Name}}Repository())) and wire getById to your routes.",
      `
      import type { Get{{Name}}UseCase } from "@/application/ports/in/get-{{name}}-use-case";

      export class {{Name}}HttpAdapter {
        private readonly useCase: Get{{Name}}UseCase;

        constructor(useCase: Get{{Name}}UseCase) {
          this.useCase = useCase;
        }

        async getById(id: string) {
          return (await this.useCase.get{{Name}}(id)) ?? null;
        }
      }
    `,
    ),
  ],
);

const cleanFrontendResource = resource(
  {
    es: "Recurso repartido por las capas: entidad, contrato del repositorio, caso de uso y repositorio HTTP.",
    en: "Resource spread across the layers: entity, repository contract, use case and HTTP repository.",
  },
  [
    entity("domain/entities/{{name}}.ts"),
    repositoryContract("domain/repositories/{{name}}-repository.ts", "@/domain/entities/{{name}}", false),
    getUseCase(
      "application/use-cases/get-{{name}}.ts",
      "@/domain/entities/{{name}}",
      "@/domain/repositories/{{name}}-repository",
      "Caso de uso: créalo en di/ con new Get{{Name}}(new Http{{Name}}Repository()) y úsalo desde presentation/.",
      "Use case: create it in di/ with new Get{{Name}}(new Http{{Name}}Repository()) and use it from presentation/.",
    ),
    code(
      "infrastructure/api/http-{{name}}-repository.ts",
      "Ajusta la URL a tu API.",
      "Adjust the URL to your API.",
      `
      import type { {{Name}} } from "@/domain/entities/{{name}}";
      import type { {{Name}}Repository } from "@/domain/repositories/{{name}}-repository";

      export class Http{{Name}}Repository implements {{Name}}Repository {
        async findById(id: string): Promise<{{Name}} | undefined> {
          const response = await fetch(\`/api/{{name}}/\${encodeURIComponent(id)}\`);
          return response.ok ? ((await response.json()) as {{Name}}) : undefined;
        }
      }
    `,
    ),
  ],
);

const nextCleanResource = resource(
  {
    es: "Recurso repartido por las capas: entidad, contrato del repositorio, caso de uso y repositorio en memoria.",
    en: "Resource spread across the layers: entity, repository contract, use case and in-memory repository.",
  },
  [
    entity("domain/entities/{{name}}.ts"),
    repositoryContract("domain/repositories/{{name}}-repository.ts", "@/domain/entities/{{name}}"),
    getUseCase(
      "application/use-cases/get-{{name}}.ts",
      "@/domain/entities/{{name}}",
      "@/domain/repositories/{{name}}-repository",
      "Caso de uso: créalo en di/ con new Get{{Name}}(new InMemory{{Name}}Repository()) y úsalo desde app/.",
      "Use case: create it in di/ with new Get{{Name}}(new InMemory{{Name}}Repository()) and use it from app/.",
    ),
    inMemoryRepository(
      "infrastructure/repositories/in-memory-{{name}}-repository.ts",
      "@/domain/entities/{{name}}",
      "@/domain/repositories/{{name}}-repository",
    ),
  ],
);

const sveltekitCleanResource = resource(
  {
    es: "Recurso repartido por las capas: entidad, contrato del repositorio, caso de uso y repositorio en memoria (en `server/`).",
    en: "Resource spread across the layers: entity, repository contract, use case and in-memory repository (in `server/`).",
  },
  [
    entity("domain/entities/{{name}}.ts"),
    repositoryContract("domain/repositories/{{name}}-repository.ts", "@/domain/entities/{{name}}"),
    getUseCase(
      "application/use-cases/get-{{name}}.ts",
      "@/domain/entities/{{name}}",
      "@/domain/repositories/{{name}}-repository",
      "Caso de uso: créalo en server/di/ con new Get{{Name}}(new InMemory{{Name}}Repository()) y úsalo desde src/routes.",
      "Use case: create it in server/di/ with new Get{{Name}}(new InMemory{{Name}}Repository()) and use it from src/routes.",
    ),
    inMemoryRepository(
      "server/infrastructure/repositories/in-memory-{{name}}-repository.ts",
      "@/domain/entities/{{name}}",
      "@/domain/repositories/{{name}}-repository",
    ),
  ],
);

const astroCleanResource = resource(nextCleanResource.description, [
  ...(nextCleanResource.files ?? []).map((file) =>
    file.path.startsWith("application/")
      ? getUseCase(
          "application/use-cases/get-{{name}}.ts",
          "@/domain/entities/{{name}}",
          "@/domain/repositories/{{name}}-repository",
          "Caso de uso: créalo en di/ con new Get{{Name}}(new InMemory{{Name}}Repository()) y úsalo desde src/pages.",
          "Use case: create it in di/ with new Get{{Name}}(new InMemory{{Name}}Repository()) and use it from src/pages.",
        )
      : file,
  ),
]);

const reactRouterCleanResource = resource(
  {
    es: "Recurso repartido por las capas: entidad, contrato del repositorio, caso de uso y repositorio en memoria (en `.server/`).",
    en: "Resource spread across the layers: entity, repository contract, use case and in-memory repository (in `.server/`).",
  },
  [
    entity("domain/entities/{{name}}.ts"),
    repositoryContract("domain/repositories/{{name}}-repository.ts", "@/domain/entities/{{name}}"),
    getUseCase(
      "application/use-cases/get-{{name}}.ts",
      "@/domain/entities/{{name}}",
      "@/domain/repositories/{{name}}-repository",
      "Caso de uso: créalo en .server/di/ con new Get{{Name}}(new InMemory{{Name}}Repository()) y úsalo desde los loaders y actions de app/routes.",
      "Use case: create it in .server/di/ with new Get{{Name}}(new InMemory{{Name}}Repository()) and use it from the loaders and actions in app/routes.",
    ),
    inMemoryRepository(
      ".server/infrastructure/repositories/in-memory-{{name}}-repository.ts",
      "@/domain/entities/{{name}}",
      "@/domain/repositories/{{name}}-repository",
    ),
  ],
);

// ── Atomic Design: un componente del framework por nivel ──────────────────────

const component = (level: string, es: string, en: string): ElementSpec => ({
  id: level,
  description: { es, en },
  path: `components/${level}s/{{Name}}`,
  readme: false,
  multiWord: ["vue"],
  files: [
    plain("{{Name}}.tsx", `
      import type { ReactNode } from "react";

      interface {{Name}}Props {
        children?: ReactNode;
      }

      export function {{Name}}({ children }: {{Name}}Props) {
        return <div className="{{name}}">{children}</div>;
      }
    `),
    plain("{{Name}}.vue", `
      <template>
        <div class="{{name}}">
          <slot />
        </div>
      </template>
    `),
    plain("{{Name}}.svelte", `
      <script lang="ts">
        import type { Snippet } from "svelte";

        let { children }: { children?: Snippet } = $props();
      </script>

      <div class="{{name}}">
        {@render children?.()}
      </div>
    `),
    {
      // Solid: props sin desestructurar (pierden la reactividad) y `class` en lugar de `className`.
      path: "{{Name}}.tsx",
      content: dedent(`
        import type { JSX } from "solid-js";

        interface {{Name}}Props {
          children?: JSX.Element;
        }

        export function {{Name}}(props: {{Name}}Props) {
          return <div class="{{name}}">{props.children}</div>;
        }
      `),
      frameworks: ["solid"],
    },
    {
      path: "{{Name}}.ts",
      content: dedent(`
        export function {{Name}}(...children: (Node | string)[]): HTMLElement {
          const element = document.createElement("div");
          element.className = "{{name}}";
          element.append(...children);
          return element;
        }
      `),
      frameworks: ["vanilla"],
    },
    {
      // Angular: componente standalone con el contenido proyectado (<ng-content />).
      path: "{{name}}.ts",
      content: dedent(`
        import { Component } from "@angular/core";

        @Component({
          selector: "app-{{name}}",
          template: \`<div class="{{name}}"><ng-content /></div>\`,
        })
        export class {{Name}} {}
      `),
      frameworks: ["angular"],
    },
    { path: "index.ts", content: 'export { {{Name}} } from "./{{Name}}";\n', frameworks: ["react", "solid", "vanilla"] },
    { path: "index.ts", content: 'export { {{Name}} } from "./{{name}}";\n', frameworks: ["angular"] },
    { path: "index.ts", content: 'export { default as {{Name}} } from "./{{Name}}.vue";\n', frameworks: ["vue"] },
    { path: "index.ts", content: 'export { default as {{Name}} } from "./{{Name}}.svelte";\n', frameworks: ["svelte"] },
  ].map((f) => {
    // Sin `frameworks` explícito, el framework sale de la extensión (.tsx sin indicar es React).
    const ext = f.path.match(/\.(tsx|vue|svelte)$/)?.[1];
    return ext && !("frameworks" in f) ? { ...f, frameworks: [{ tsx: "react", vue: "vue", svelte: "svelte" }[ext]!] } : f;
  }),
});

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
  atomic: [
    component("atom", "Átomo: componente mínimo (botón, input, icono).", "Atom: smallest component (button, input, icon)."),
    component("molecule", "Molécula: combinación simple de átomos.", "Molecule: simple combination of atoms."),
    component("organism", "Organismo: sección compleja de moléculas y átomos.", "Organism: complex section of molecules and atoms."),
    component("template", "Plantilla: esqueleto de página sin datos reales.", "Template: page skeleton without real data."),
  ],
  "clean-frontend": [cleanFrontendResource],
  "feature-based": [
    feature({ es: "Funcionalidad de negocio en `features/`.", en: "Business feature in `features/`." }, [
      components,
      dir("state", "Estado local de la feature (store, hooks o composables).", "Feature-local state (store, hooks or composables)."),
      dir("api", "Llamadas a la API que solo usa esta feature.", "API calls used only by this feature."),
      dir("types", "Tipos y contratos de la feature.", "Types and contracts of the feature."),
    ]),
  ],

  // ── Backend ───────────────────────────────────────────────────────────────
  layered: [layeredResource],
  clean: [cleanResource],
  hexagonal: [hexagonalResource],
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
            constructor(private readonly {{nameCamel}}Service: {{Name}}Service) {}

            @Get()
            findAll() {
              return this.{{nameCamel}}Service.findAll();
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
  "next-clean": [nextCleanResource],
  "sveltekit-feature-based": [
    feature({ es: "Funcionalidad de negocio en `src/lib/features/`.", en: "Business feature in `src/lib/features/`." }, [
      components,
      dir(
        "server",
        "Código de servidor de la feature (cargas, acciones). SvelteKit impide importarlo desde el navegador.",
        "Server code of the feature (loads, actions). SvelteKit prevents importing it in the browser.",
      ),
    ]),
  ],
  "sveltekit-clean": [sveltekitCleanResource],
  "astro-feature-based": [
    feature({ es: "Funcionalidad de negocio en `src/features/`.", en: "Business feature in `src/features/`." }, [
      dir("components", "Componentes de la feature (.astro, o islas de otros frameworks).", "Feature components (.astro, or islands from other frameworks)."),
      dir(
        "server",
        "Código de servidor de la feature, para endpoints y para el frontmatter de las páginas. No se importa desde las islas.",
        "Server code of the feature, for endpoints and page frontmatter. Not imported from islands.",
      ),
    ]),
  ],
  "astro-clean": [astroCleanResource],
  "react-router-feature-based": [
    feature({ es: "Funcionalidad de negocio en `app/features/`.", en: "Business feature in `app/features/`." }, [
      components,
      dir(
        ".server",
        "Código de servidor de la feature (para loaders y actions). React Router impide importarlo desde el cliente.",
        "Server code of the feature (for loaders and actions). React Router prevents importing it from client code.",
      ),
    ]),
  ],
  "react-router-clean": [reactRouterCleanResource],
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
