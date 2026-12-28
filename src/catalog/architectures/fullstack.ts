import type { Architecture } from "../../core/types";

const appsLayer = {
  path: "apps",
  description: {
    es: "Aplicaciones desplegables. Cada una tiene su propia arquitectura (ver su ARCHITECTURE.md).",
    en: "Deployable applications. Each one has its own architecture (see its ARCHITECTURE.md).",
  },
};

export const nextFeatureBased: Architecture = {
  id: "next-feature-based",
  name: "Feature-based (Next.js)",
  description: {
    es:
      "`src/app` solo define rutas y delega en `features`. Cada feature agrupa componentes, server actions y " +
      "consultas; el código exclusivo de servidor vive en `src/server`.",
    en:
      "`src/app` only defines routes and delegates to `features`. Each feature groups components, server actions " +
      "and queries; server-only code lives in `src/server`.",
  },
  appliesTo: ["fullstack"],
  frameworks: ["nextjs"],
  tree: [
    {
      path: "app",
      description: {
        es: "App Router: solo rutas, layouts y route handlers. Delegan en features.",
        en: "App Router: only routes, layouts and route handlers. They delegate to features.",
      },
    },
    {
      path: "features",
      description: { es: "Una carpeta por funcionalidad de negocio.", en: "One folder per business feature." },
    },
    {
      path: "features/auth/components",
      description: {
        es: "Componentes (server y client) de la feature de ejemplo.",
        en: "Components (server and client) of the example feature.",
      },
    },
    {
      path: "features/auth/actions",
      description: { es: "Server Actions de la feature.", en: "Server Actions of the feature." },
    },
    {
      path: "features/auth/queries",
      description: {
        es: "Lecturas de datos de la feature (usadas desde Server Components).",
        en: "Data reads of the feature (used from Server Components).",
      },
    },
    {
      path: "components/ui",
      description: { es: "Componentes de UI genéricos y reutilizables.", en: "Generic, reusable UI components." },
    },
    {
      path: "server/db",
      description: {
        es: "Cliente de base de datos y esquemas. Solo se importa desde el servidor.",
        en: "Database client and schemas. Imported only from the server.",
      },
    },
    {
      path: "server/services",
      description: {
        es: "Lógica de negocio de servidor compartida entre features.",
        en: "Server business logic shared across features.",
      },
    },
    {
      path: "lib",
      description: { es: "Utilidades isomórficas (cliente y servidor).", en: "Isomorphic utilities (client and server)." },
    },
    { path: "types", description: { es: "Tipos compartidos.", en: "Shared types." } },
  ],
};

export const nextClean: Architecture = {
  id: "next-clean",
  name: "Clean Architecture (Next.js)",
  description: {
    es:
      "Next.js actúa como capa de presentación. El dominio y los casos de uso son independientes del framework, " +
      "y la infraestructura implementa los contratos del dominio.",
    en:
      "Next.js acts as the presentation layer. The domain and use cases are framework-independent, " +
      "and the infrastructure implements the domain contracts.",
  },
  appliesTo: ["fullstack"],
  frameworks: ["nextjs"],
  tree: [
    {
      path: "app",
      description: {
        es: "Capa de presentación: rutas, layouts, route handlers y server actions.",
        en: "Presentation layer: routes, layouts, route handlers and server actions.",
      },
    },
    { path: "presentation/components", description: { es: "Componentes de UI.", en: "UI components." } },
    {
      path: "presentation/hooks",
      description: {
        es: "Hooks de cliente que conectan la UI con los casos de uso.",
        en: "Client hooks connecting the UI with the use cases.",
      },
    },
    {
      path: "application/use-cases",
      description: { es: "Casos de uso, independientes de Next.js.", en: "Use cases, independent of Next.js." },
    },
    {
      path: "domain/entities",
      description: { es: "Entidades y reglas de negocio puras.", en: "Pure entities and business rules." },
    },
    { path: "domain/repositories", description: { es: "Interfaces de repositorio.", en: "Repository interfaces." } },
    {
      path: "infrastructure/db",
      description: { es: "Cliente de base de datos y esquemas.", en: "Database client and schemas." },
    },
    {
      path: "infrastructure/repositories",
      description: { es: "Implementaciones de los repositorios.", en: "Repository implementations." },
    },
    {
      path: "di",
      description: {
        es: "Composition root: crea e inyecta las implementaciones.",
        en: "Composition root: creates and injects the implementations.",
      },
    },
  ],
};

export const nuxtFeatureBased: Architecture = {
  id: "nuxt-feature-based",
  name: "Feature-based (Nuxt)",
  description: {
    es:
      "Usa las convenciones de Nuxt (pages, components, composables, server) y agrupa la lógica de negocio por " +
      "feature en `app/features`, con su contraparte de servidor en `server/`.",
    en:
      "Uses Nuxt conventions (pages, components, composables, server) and groups business logic by feature in " +
      "`app/features`, with its server counterpart in `server/`.",
  },
  appliesTo: ["fullstack"],
  frameworks: ["nuxt"],
  tree: [
    {
      path: "pages",
      description: { es: "Rutas basadas en archivos. Delegan en features.", en: "File-based routes. They delegate to features." },
    },
    { path: "layouts", description: { es: "Layouts de página.", en: "Page layouts." } },
    {
      path: "components/ui",
      description: {
        es: "Componentes genéricos (auto-importados por Nuxt).",
        en: "Generic components (auto-imported by Nuxt).",
      },
    },
    {
      path: "composables",
      description: { es: "Composables compartidos (auto-importados).", en: "Shared composables (auto-imported)." },
    },
    { path: "middleware", description: { es: "Middlewares de ruta del cliente.", en: "Client route middlewares." } },
    {
      path: "features",
      description: {
        es: "Una carpeta por feature; se importa explícitamente (no se auto-importa).",
        en: "One folder per feature; imported explicitly (not auto-imported).",
      },
    },
    {
      path: "features/auth/components",
      description: { es: "Componentes de la feature de ejemplo.", en: "Components of the example feature." },
    },
    {
      path: "features/auth/composables",
      description: { es: "Estado y lógica de la feature.", en: "State and logic of the feature." },
    },
    {
      path: "~/server/api",
      description: { es: "Endpoints de la API (Nitro), uno por archivo.", en: "API endpoints (Nitro), one per file." },
    },
    {
      path: "~/server/services",
      description: { es: "Lógica de negocio del servidor.", en: "Server business logic." },
    },
    {
      path: "~/server/utils",
      description: {
        es: "Utilidades de servidor (auto-importadas en server/).",
        en: "Server utilities (auto-imported in server/).",
      },
    },
    {
      path: "~/shared/types",
      description: { es: "Tipos compartidos entre app/ y server/.", en: "Types shared between app/ and server/." },
    },
  ],
};

export const nuxtLayers: Architecture = {
  id: "nuxt-layers",
  name: { es: "Nuxt Layers (modular)", en: "Nuxt Layers (modular)" },
  description: {
    es:
      "Cada dominio es una capa de Nuxt en `layers/` con sus propias páginas, componentes y API. " +
      "Nuxt registra automáticamente las capas, lo que permite equipos y features aislados.",
    en:
      "Each domain is a Nuxt layer in `layers/` with its own pages, components and API. " +
      "Nuxt registers layers automatically, enabling isolated teams and features.",
  },
  appliesTo: ["fullstack"],
  frameworks: ["nuxt"],
  tree: [
    {
      path: "~/layers",
      description: { es: "Capas de Nuxt registradas automáticamente.", en: "Automatically registered Nuxt layers." },
    },
    {
      path: "~/layers/base/app/components",
      description: {
        es: "Capa base: componentes y estilos compartidos por todas las capas.",
        en: "Base layer: components and styles shared by all layers.",
      },
    },
    {
      path: "~/layers/base/app/composables",
      description: { es: "Composables compartidos.", en: "Shared composables." },
    },
    {
      path: "~/layers/auth/app/pages",
      description: {
        es: "Capa de ejemplo: páginas del dominio de autenticación.",
        en: "Example layer: pages of the authentication domain.",
      },
    },
    {
      path: "~/layers/auth/app/components",
      description: {
        es: "Componentes del dominio de autenticación.",
        en: "Components of the authentication domain.",
      },
    },
    {
      path: "~/layers/auth/server/api",
      description: {
        es: "Endpoints de API del dominio de autenticación.",
        en: "API endpoints of the authentication domain.",
      },
    },
  ],
  files: [
    { path: "~/layers/base/nuxt.config.ts", content: "export default defineNuxtConfig({});\n" },
    { path: "~/layers/auth/nuxt.config.ts", content: "export default defineNuxtConfig({});\n" },
  ],
};

const svelteRoutes = (es: string, en: string) => ({ path: "~/src/routes", description: { es, en } });

export const sveltekitFeatureBased: Architecture = {
  id: "sveltekit-feature-based",
  name: "Feature-based (SvelteKit)",
  description: {
    es:
      "`src/routes` solo define rutas, cargas de datos y endpoints, y delega en `src/lib/features`. Cada feature " +
      "agrupa sus componentes y su código de servidor; lo exclusivo de servidor vive en carpetas `server/`, que " +
      "SvelteKit impide importar desde el navegador.",
    en:
      "`src/routes` only defines routes, data loading and endpoints, and delegates to `src/lib/features`. Each " +
      "feature groups its components and its server code; server-only code lives in `server/` folders, which " +
      "SvelteKit prevents from being imported in the browser.",
  },
  appliesTo: ["fullstack"],
  frameworks: ["sveltekit"],
  tree: [
    svelteRoutes(
      "Rutas por archivos: +page.svelte, +layout.svelte, +page.server.ts y +server.ts. Delegan en las features.",
      "File-based routes: +page.svelte, +layout.svelte, +page.server.ts and +server.ts. They delegate to features.",
    ),
    {
      path: "features",
      description: { es: "Una carpeta por funcionalidad de negocio.", en: "One folder per business feature." },
    },
    {
      path: "features/auth/components",
      description: { es: "Componentes de la feature de ejemplo.", en: "Components of the example feature." },
    },
    {
      path: "features/auth/server",
      description: {
        es: "Código de servidor de la feature (cargas, acciones). SvelteKit impide importarlo desde el navegador.",
        en: "Server code of the feature (loads, actions). SvelteKit prevents importing it in the browser.",
      },
    },
    {
      path: "components/ui",
      description: { es: "Componentes de UI genéricos y reutilizables.", en: "Generic, reusable UI components." },
    },
    {
      path: "server/db",
      description: {
        es: "Cliente de base de datos y esquemas. Solo de servidor.",
        en: "Database client and schemas. Server only.",
      },
    },
    {
      path: "server/services",
      description: {
        es: "Lógica de negocio de servidor compartida entre features.",
        en: "Server business logic shared between features.",
      },
    },
    {
      path: "utils",
      description: { es: "Utilidades isomórficas (cliente y servidor).", en: "Isomorphic utilities (client and server)." },
    },
    { path: "types", description: { es: "Tipos compartidos.", en: "Shared types." } },
  ],
};

export const sveltekitClean: Architecture = {
  id: "sveltekit-clean",
  name: "Clean Architecture (SvelteKit)",
  description: {
    es:
      "SvelteKit actúa como capa de presentación (`src/routes`). El dominio y los casos de uso son independientes " +
      "del framework; la infraestructura y la composición viven en `src/lib/server`, que SvelteKit impide importar " +
      "desde el navegador.",
    en:
      "SvelteKit acts as the presentation layer (`src/routes`). The domain and use cases are framework-independent; " +
      "the infrastructure and the composition live in `src/lib/server`, which SvelteKit prevents from being " +
      "imported in the browser.",
  },
  appliesTo: ["fullstack"],
  frameworks: ["sveltekit"],
  tree: [
    svelteRoutes(
      "Capa de presentación: rutas, cargas de datos, acciones y endpoints (+server.ts).",
      "Presentation layer: routes, data loading, actions and endpoints (+server.ts).",
    ),
    { path: "presentation/components", description: { es: "Componentes de UI.", en: "UI components." } },
    {
      path: "application/use-cases",
      description: { es: "Casos de uso, independientes de SvelteKit.", en: "Use cases, independent of SvelteKit." },
    },
    {
      path: "domain/entities",
      description: { es: "Entidades y reglas de negocio puras.", en: "Pure entities and business rules." },
    },
    { path: "domain/repositories", description: { es: "Interfaces de repositorio.", en: "Repository interfaces." } },
    {
      path: "server/infrastructure/db",
      description: { es: "Cliente de base de datos y esquemas.", en: "Database client and schemas." },
    },
    {
      path: "server/infrastructure/repositories",
      description: { es: "Implementaciones de los repositorios.", en: "Repository implementations." },
    },
    {
      path: "server/di",
      description: {
        es: "Composition root: crea e inyecta las implementaciones. Solo de servidor.",
        en: "Composition root: creates and injects the implementations. Server only.",
      },
    },
  ],
};

export const astroFeatureBased: Architecture = {
  id: "astro-feature-based",
  name: "Feature-based (Astro)",
  description: {
    es:
      "`src/pages` define las rutas (páginas .astro y endpoints) y delega en `features`. Cada feature agrupa sus " +
      "componentes y su código de servidor; lo compartido de servidor vive en `src/server`.",
    en:
      "`src/pages` defines the routes (.astro pages and endpoints) and delegates to `features`. Each feature groups " +
      "its components and its server code; shared server code lives in `src/server`.",
  },
  appliesTo: ["fullstack"],
  frameworks: ["astro"],
  tree: [
    {
      path: "pages",
      description: {
        es: "Rutas por archivos: páginas .astro y endpoints .ts (con prerender = false si se ejecutan en servidor).",
        en: "File-based routes: .astro pages and .ts endpoints (with prerender = false when they run on the server).",
      },
    },
    { path: "layouts", description: { es: "Layouts de página.", en: "Page layouts." } },
    {
      path: "components/ui",
      description: { es: "Componentes de UI genéricos y reutilizables.", en: "Generic, reusable UI components." },
    },
    {
      path: "features",
      description: { es: "Una carpeta por funcionalidad de negocio.", en: "One folder per business feature." },
    },
    {
      path: "features/auth/components",
      description: {
        es: "Componentes de la feature de ejemplo (.astro, o islas de otros frameworks).",
        en: "Components of the example feature (.astro, or islands from other frameworks).",
      },
    },
    {
      path: "features/auth/server",
      description: {
        es: "Código de servidor de la feature, para endpoints y para el frontmatter de las páginas. No se importa desde las islas.",
        en: "Server code of the feature, for endpoints and page frontmatter. Not imported from islands.",
      },
    },
    {
      path: "server/db",
      description: { es: "Cliente de base de datos y esquemas. Solo de servidor.", en: "Database client and schemas. Server only." },
    },
    {
      path: "server/services",
      description: {
        es: "Lógica de negocio de servidor compartida entre features.",
        en: "Server business logic shared between features.",
      },
    },
    {
      path: "utils",
      description: { es: "Utilidades isomórficas (cliente y servidor).", en: "Isomorphic utilities (client and server)." },
    },
    { path: "types", description: { es: "Tipos compartidos.", en: "Shared types." } },
  ],
};

export const astroClean: Architecture = {
  id: "astro-clean",
  name: "Clean Architecture (Astro)",
  description: {
    es:
      "Astro actúa como capa de presentación (`src/pages` y `presentation`). El dominio y los casos de uso son " +
      "independientes del framework, y la infraestructura implementa los contratos del dominio.",
    en:
      "Astro acts as the presentation layer (`src/pages` and `presentation`). The domain and use cases are " +
      "framework-independent, and the infrastructure implements the domain contracts.",
  },
  appliesTo: ["fullstack"],
  frameworks: ["astro"],
  tree: [
    {
      path: "pages",
      description: {
        es: "Capa de presentación: páginas .astro y endpoints.",
        en: "Presentation layer: .astro pages and endpoints.",
      },
    },
    { path: "presentation/layouts", description: { es: "Layouts de página.", en: "Page layouts." } },
    { path: "presentation/components", description: { es: "Componentes de UI.", en: "UI components." } },
    {
      path: "application/use-cases",
      description: { es: "Casos de uso, independientes de Astro.", en: "Use cases, independent of Astro." },
    },
    {
      path: "domain/entities",
      description: { es: "Entidades y reglas de negocio puras.", en: "Pure entities and business rules." },
    },
    { path: "domain/repositories", description: { es: "Interfaces de repositorio.", en: "Repository interfaces." } },
    {
      path: "infrastructure/db",
      description: { es: "Cliente de base de datos y esquemas.", en: "Database client and schemas." },
    },
    {
      path: "infrastructure/repositories",
      description: { es: "Implementaciones de los repositorios.", en: "Repository implementations." },
    },
    {
      path: "di",
      description: {
        es: "Composition root: crea e inyecta las implementaciones.",
        en: "Composition root: creates and injects the implementations.",
      },
    },
  ],
};

const serverOnly = {
  es: "React Router impide importarlo desde el código de cliente.",
  en: "React Router prevents importing it from client code.",
};

export const reactRouterFeatureBased: Architecture = {
  id: "react-router-feature-based",
  name: "Feature-based (React Router)",
  description: {
    es:
      "`app/routes` define las rutas (componentes, loaders, actions y rutas de recursos) y delega en `features`. " +
      "Cada feature agrupa sus componentes y su código de servidor; lo exclusivo de servidor vive en carpetas " +
      "`.server/`, que React Router impide importar desde el cliente.",
    en:
      "`app/routes` defines the routes (components, loaders, actions and resource routes) and delegates to " +
      "`features`. Each feature groups its components and its server code; server-only code lives in `.server/` " +
      "folders, which React Router prevents from being imported in client code.",
  },
  appliesTo: ["fullstack"],
  frameworks: ["react-router"],
  tree: [
    {
      path: "routes",
      description: {
        es: "Módulos de ruta por archivos (_index.tsx, api.users.ts…): componentes, loaders y actions. Delegan en las features.",
        en: "File-based route modules (_index.tsx, api.users.ts…): components, loaders and actions. They delegate to features.",
      },
    },
    {
      path: "features",
      description: { es: "Una carpeta por funcionalidad de negocio.", en: "One folder per business feature." },
    },
    {
      path: "features/auth/components",
      description: { es: "Componentes de la feature de ejemplo.", en: "Components of the example feature." },
    },
    {
      path: "features/auth/.server",
      description: {
        es: `Código de servidor de la feature (para loaders y actions). ${serverOnly.es}`,
        en: `Server code of the feature (for loaders and actions). ${serverOnly.en}`,
      },
    },
    {
      path: "components/ui",
      description: { es: "Componentes de UI genéricos y reutilizables.", en: "Generic, reusable UI components." },
    },
    {
      path: ".server/db",
      description: { es: `Cliente de base de datos y esquemas. ${serverOnly.es}`, en: `Database client and schemas. ${serverOnly.en}` },
    },
    {
      path: ".server/services",
      description: {
        es: `Lógica de negocio de servidor compartida entre features. ${serverOnly.es}`,
        en: `Server business logic shared between features. ${serverOnly.en}`,
      },
    },
    {
      path: "utils",
      description: { es: "Utilidades isomórficas (cliente y servidor).", en: "Isomorphic utilities (client and server)." },
    },
    { path: "types", description: { es: "Tipos compartidos.", en: "Shared types." } },
  ],
};

export const reactRouterClean: Architecture = {
  id: "react-router-clean",
  name: "Clean Architecture (React Router)",
  description: {
    es:
      "React Router actúa como capa de presentación (`app/routes`). El dominio y los casos de uso son " +
      "independientes del framework; la infraestructura y la composición viven en `app/.server`, que React " +
      "Router impide importar desde el cliente.",
    en:
      "React Router acts as the presentation layer (`app/routes`). The domain and use cases are " +
      "framework-independent; the infrastructure and the composition live in `app/.server`, which React " +
      "Router prevents from being imported in client code.",
  },
  appliesTo: ["fullstack"],
  frameworks: ["react-router"],
  tree: [
    {
      path: "routes",
      description: {
        es: "Capa de presentación: módulos de ruta con sus loaders, actions y rutas de recursos.",
        en: "Presentation layer: route modules with their loaders, actions and resource routes.",
      },
    },
    { path: "presentation/components", description: { es: "Componentes de UI.", en: "UI components." } },
    {
      path: "application/use-cases",
      description: { es: "Casos de uso, independientes de React Router.", en: "Use cases, independent of React Router." },
    },
    {
      path: "domain/entities",
      description: { es: "Entidades y reglas de negocio puras.", en: "Pure entities and business rules." },
    },
    { path: "domain/repositories", description: { es: "Interfaces de repositorio.", en: "Repository interfaces." } },
    {
      path: ".server/infrastructure/db",
      description: { es: "Cliente de base de datos y esquemas.", en: "Database client and schemas." },
    },
    {
      path: ".server/infrastructure/repositories",
      description: { es: "Implementaciones de los repositorios.", en: "Repository implementations." },
    },
    {
      path: ".server/di",
      description: {
        es: `Composition root: crea e inyecta las implementaciones. ${serverOnly.es}`,
        en: `Composition root: creates and injects the implementations. ${serverOnly.en}`,
      },
    },
  ],
};

export const monorepoBasic: Architecture = {
  id: "monorepo-basic",
  name: { es: "Monorepo básico", en: "Basic monorepo" },
  description: {
    es: "Dos aplicaciones (web y api) y un paquete compartido de tipos y utilidades.",
    en: "Two applications (web and api) and a shared package of types and utilities.",
  },
  appliesTo: ["fullstack"],
  frameworks: ["monorepo"],
  tree: [
    appsLayer,
    {
      path: "packages/shared",
      description: {
        es: "Tipos y utilidades compartidos entre apps. No depende de ninguna app.",
        en: "Types and utilities shared between apps. Does not depend on any app.",
      },
    },
  ],
};

export const monorepoPackages: Architecture = {
  id: "monorepo-packages",
  name: { es: "Monorepo con paquetes compartidos", en: "Monorepo with shared packages" },
  description: {
    es:
      "Además de las apps, separa contratos de API, UI y configuración en paquetes propios para reutilizarlos " +
      "entre aplicaciones.",
    en: "Besides the apps, splits API contracts, UI and configuration into their own packages to reuse them across apps.",
  },
  appliesTo: ["fullstack"],
  frameworks: ["monorepo"],
  tree: [
    appsLayer,
    { path: "packages/shared", description: { es: "Tipos y utilidades genéricos.", en: "Generic types and utilities." } },
    {
      path: "packages/contracts",
      description: {
        es: "Contratos de la API (esquemas, DTOs) compartidos por web y api.",
        en: "API contracts (schemas, DTOs) shared by web and api.",
      },
    },
    {
      path: "packages/ui",
      description: {
        es: "Sistema de diseño / componentes de UI reutilizables.",
        en: "Design system / reusable UI components.",
      },
    },
    {
      path: "packages/config",
      description: {
        es: "Configuración compartida (tsconfig base, linters, formateadores).",
        en: "Shared configuration (base tsconfig, linters, formatters).",
      },
    },
    {
      path: "tooling",
      description: {
        es: "Scripts de desarrollo, CI y automatización del repositorio.",
        en: "Development, CI and repository automation scripts.",
      },
    },
  ],
};

export const fullstackArchitectures = [
  nextFeatureBased,
  nextClean,
  nuxtFeatureBased,
  nuxtLayers,
  sveltekitFeatureBased,
  sveltekitClean,
  astroFeatureBased,
  astroClean,
  reactRouterFeatureBased,
  reactRouterClean,
  monorepoBasic,
  monorepoPackages,
];
