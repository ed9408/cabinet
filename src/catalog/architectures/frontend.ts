import type { Architecture } from "../../core/types";

export const featureSliced: Architecture = {
  id: "fsd",
  name: "Feature-Sliced Design",
  description: {
    es:
      "Organiza el código en capas estandarizadas (app → pages → widgets → features → entities → shared). " +
      "Una capa solo puede importar de las capas inferiores, y cada slice expone una API pública (index).",
    en:
      "Organizes code into standardized layers (app → pages → widgets → features → entities → shared). " +
      "A layer may only import from the layers below it, and each slice exposes a public API (index).",
  },
  appliesTo: ["frontend"],
  tree: [
    {
      path: "app",
      description: {
        es: "Inicialización de la aplicación: providers, router, estilos globales y configuración de arranque.",
        en: "Application initialization: providers, router, global styles and startup configuration.",
      },
    },
    {
      path: "pages",
      description: {
        es: "Páginas completas. Componen widgets y features; no contienen lógica de negocio propia.",
        en: "Full pages. They compose widgets and features; they hold no business logic of their own.",
      },
    },
    {
      path: "widgets",
      description: {
        es: "Bloques de UI grandes y autónomos (cabecera, barra lateral, feed) que combinan features y entities.",
        en: "Large self-contained UI blocks (header, sidebar, feed) that combine features and entities.",
      },
    },
    {
      path: "features",
      description: {
        es: "Interacciones del usuario con valor de negocio (iniciar sesión, añadir al carrito). Un slice por feature.",
        en: "User interactions with business value (log in, add to cart). One slice per feature.",
      },
    },
    {
      path: "entities",
      description: {
        es: "Entidades de negocio (usuario, producto): modelo, UI de representación y acceso a su API.",
        en: "Business entities (user, product): model, presentational UI and access to their API.",
      },
    },
    {
      path: "shared",
      description: {
        es: "Código reutilizable sin conocimiento del negocio. No importa de ninguna otra capa.",
        en: "Reusable code with no business knowledge. It does not import from any other layer.",
      },
    },
    {
      path: "shared/ui",
      description: {
        es: "Kit de componentes visuales genéricos (botones, inputs, modales).",
        en: "Kit of generic visual components (buttons, inputs, modals).",
      },
    },
    {
      path: "shared/api",
      description: {
        es: "Cliente HTTP base, interceptores y configuración de peticiones.",
        en: "Base HTTP client, interceptors and request configuration.",
      },
    },
    {
      path: "shared/lib",
      description: {
        es: "Utilidades y helpers genéricos (fechas, formato, hooks/composables comunes).",
        en: "Generic utilities and helpers (dates, formatting, common hooks/composables).",
      },
    },
    {
      path: "shared/config",
      description: {
        es: "Constantes y variables de entorno tipadas.",
        en: "Constants and typed environment variables.",
      },
    },
  ],
};

export const atomicDesign: Architecture = {
  id: "atomic",
  name: "Atomic Design",
  description: {
    es:
      "Organiza la UI por nivel de composición: átomos → moléculas → organismos → plantillas → páginas. " +
      "Ideal para proyectos centrados en un sistema de diseño.",
    en:
      "Organizes the UI by composition level: atoms → molecules → organisms → templates → pages. " +
      "Ideal for projects built around a design system.",
  },
  appliesTo: ["frontend"],
  tree: [
    {
      path: "components/atoms",
      description: {
        es: "Elementos mínimos e indivisibles: botón, input, etiqueta, icono.",
        en: "Smallest indivisible elements: button, input, label, icon.",
      },
    },
    {
      path: "components/molecules",
      description: {
        es: "Combinaciones simples de átomos con una función concreta: campo de formulario, buscador.",
        en: "Simple combinations of atoms with a single purpose: form field, search box.",
      },
    },
    {
      path: "components/organisms",
      description: {
        es: "Secciones complejas formadas por moléculas y átomos: cabecera, tarjeta de producto, formulario.",
        en: "Complex sections made of molecules and atoms: header, product card, form.",
      },
    },
    {
      path: "components/templates",
      description: {
        es: "Esqueletos de página que definen la disposición de los organismos, sin datos reales.",
        en: "Page skeletons that define the layout of organisms, without real data.",
      },
    },
    {
      path: "pages",
      description: {
        es: "Instancias de plantillas con datos reales; conectan la UI con el estado y los servicios.",
        en: "Template instances with real data; they connect the UI with state and services.",
      },
    },
    {
      path: "services",
      description: { es: "Acceso a APIs y fuentes de datos externas.", en: "Access to APIs and external data sources." },
    },
    { path: "store", description: { es: "Estado global de la aplicación.", en: "Global application state." } },
    {
      path: "lib",
      description: {
        es: "Utilidades, helpers y lógica reutilizable sin UI.",
        en: "Utilities, helpers and reusable logic without UI.",
      },
    },
    {
      path: "styles",
      description: { es: "Tokens de diseño, temas y estilos globales.", en: "Design tokens, themes and global styles." },
    },
    {
      path: "assets",
      description: { es: "Imágenes, fuentes e iconos estáticos.", en: "Static images, fonts and icons." },
    },
  ],
};

export const featureBasedFrontend: Architecture = {
  id: "feature-based",
  name: "Feature-based",
  description: {
    es:
      "Agrupa el código por funcionalidad de negocio: cada feature contiene sus componentes, estado, API y tipos. " +
      "Lo compartido vive en `shared`. Escala bien y facilita borrar o mover features completas.",
    en:
      "Groups code by business feature: each feature holds its own components, state, API and types. " +
      "Shared code lives in `shared`. Scales well and makes it easy to remove or move whole features.",
  },
  appliesTo: ["frontend"],
  tree: [
    {
      path: "app",
      description: {
        es: "Arranque de la aplicación: router, providers y layout raíz.",
        en: "Application bootstrap: router, providers and root layout.",
      },
    },
    {
      path: "features",
      description: {
        es: "Una carpeta por funcionalidad de negocio. Las features no se importan entre sí directamente.",
        en: "One folder per business feature. Features do not import each other directly.",
      },
    },
    {
      path: "features/auth",
      description: {
        es: "Feature de ejemplo (autenticación). Expone su API pública desde un archivo index.",
        en: "Example feature (authentication). Exposes its public API from an index file.",
      },
    },
    {
      path: "features/auth/components",
      description: { es: "Componentes de UI propios de la feature.", en: "UI components owned by the feature." },
    },
    {
      path: "features/auth/state",
      description: {
        es: "Estado local de la feature (store, hooks o composables).",
        en: "Feature-local state (store, hooks or composables).",
      },
    },
    {
      path: "features/auth/api",
      description: { es: "Llamadas a la API que solo usa esta feature.", en: "API calls used only by this feature." },
    },
    {
      path: "features/auth/types",
      description: { es: "Tipos y contratos de la feature.", en: "Types and contracts of the feature." },
    },
    {
      path: "shared/components",
      description: {
        es: "Componentes de UI reutilizables por varias features.",
        en: "UI components reused by several features.",
      },
    },
    {
      path: "shared/api",
      description: {
        es: "Cliente HTTP base y configuración común de peticiones.",
        en: "Base HTTP client and common request configuration.",
      },
    },
    { path: "shared/utils", description: { es: "Funciones utilitarias genéricas.", en: "Generic utility functions." } },
    {
      path: "assets",
      description: { es: "Recursos estáticos (imágenes, fuentes).", en: "Static resources (images, fonts)." },
    },
  ],
};

export const cleanFrontend: Architecture = {
  id: "clean-frontend",
  name: "Clean Architecture (frontend)",
  description: {
    es:
      "Separa dominio, casos de uso, infraestructura y presentación. Las dependencias apuntan hacia el dominio: " +
      "la UI y la infraestructura dependen de interfaces definidas en el dominio, nunca al revés.",
    en:
      "Separates domain, use cases, infrastructure and presentation. Dependencies point toward the domain: " +
      "the UI and infrastructure depend on interfaces defined in the domain, never the other way around.",
  },
  appliesTo: ["frontend"],
  tree: [
    {
      path: "domain/entities",
      description: {
        es: "Modelos de negocio puros, sin dependencias del framework.",
        en: "Pure business models, with no framework dependencies.",
      },
    },
    {
      path: "domain/repositories",
      description: {
        es: "Interfaces (contratos) de acceso a datos que la infraestructura implementa.",
        en: "Data access interfaces (contracts) implemented by the infrastructure.",
      },
    },
    {
      path: "application/use-cases",
      description: {
        es: "Casos de uso: orquestan entidades y repositorios para cumplir una acción del usuario.",
        en: "Use cases: orchestrate entities and repositories to fulfill a user action.",
      },
    },
    {
      path: "infrastructure/api",
      description: {
        es: "Implementaciones de los repositorios contra APIs HTTP.",
        en: "Repository implementations backed by HTTP APIs.",
      },
    },
    {
      path: "infrastructure/storage",
      description: {
        es: "Implementaciones sobre localStorage, IndexedDB u otras fuentes locales.",
        en: "Implementations over localStorage, IndexedDB or other local sources.",
      },
    },
    {
      path: "presentation/components",
      description: {
        es: "Componentes de UI; solo invocan casos de uso, nunca la infraestructura.",
        en: "UI components; they only call use cases, never the infrastructure.",
      },
    },
    {
      path: "presentation/pages",
      description: { es: "Pantallas/rutas de la aplicación.", en: "Application screens/routes." },
    },
    {
      path: "presentation/state",
      description: {
        es: "Estado de la UI (stores, hooks, composables) que conecta componentes y casos de uso.",
        en: "UI state (stores, hooks, composables) connecting components and use cases.",
      },
    },
    {
      path: "di",
      description: {
        es: "Composición: instancia implementaciones concretas e inyecta dependencias.",
        en: "Composition: instantiates concrete implementations and injects dependencies.",
      },
    },
  ],
};

export const frontendArchitectures = [featureSliced, atomicDesign, featureBasedFrontend, cleanFrontend];
