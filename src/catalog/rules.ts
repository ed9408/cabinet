import type { DependencyRule } from "../core/types";

/**
 * Reglas de dependencias de cada arquitectura interna (se comprueban con dependency-cruiser).
 *
 * `from`, `to` y `toNot` son expresiones regulares sobre la ruta de los archivos, relativas a la carpeta
 * de código del framework (`src`, `app`…) o, si empiezan por `~/`, a la raíz del proyecto. En `to` y
 * `toNot`, `$1`, `$2`… se refieren a los grupos de `from`: así "una feature no importa otra feature" se
 * escribe sin enumerar las features.
 *
 * Criterio: solo reglas que la propia arquitectura establece claramente; ante la duda, no se añade
 * (una regla que salta con código correcto hace que el equipo deje de usarlas).
 */
const r = (name: string, es: string, en: string, from: string, to: string, toNot?: string): DependencyRule => ({
  name,
  description: { es, en },
  from,
  to,
  ...(toNot && { toNot }),
});

/** Slices de una misma capa aislados entre sí (`features/a` no importa `features/b`). */
const isolated = (layer: string, es: string, en: string, name = `${layer.replace(/\W+/g, "-")}-aisladas`) =>
  r(name, es, en, `${layer}/([^/]+)/`, `${layer}/`, `${layer}/$1/`);

export const ARCHITECTURE_RULES: Record<string, DependencyRule[]> = {
  // ── Frontend ──────────────────────────────────────────────────────────────
  fsd: [
    r("fsd-shared", "`shared` no importa de ninguna otra capa.", "`shared` does not import from any other layer.",
      "shared/", "(app|pages|widgets|features|entities)/"),
    r("fsd-entities", "`entities` solo importa de `shared`.", "`entities` only imports from `shared`.",
      "entities/", "(app|pages|widgets|features)/"),
    r("fsd-features", "`features` solo importa de `entities` y `shared`.", "`features` only imports from `entities` and `shared`.",
      "features/", "(app|pages|widgets)/"),
    r("fsd-widgets", "`widgets` no importa de `pages` ni de `app`.", "`widgets` does not import from `pages` or `app`.",
      "widgets/", "(app|pages)/"),
    r("fsd-pages", "`pages` no importa de `app`.", "`pages` does not import from `app`.", "pages/", "app/"),
    r("fsd-slices-aislados",
      "Los slices de una misma capa (`pages`, `widgets`, `features`) no se importan entre sí.",
      "Slices of the same layer (`pages`, `widgets`, `features`) do not import each other.",
      "(pages|widgets|features)/([^/]+)/", "$1/", "$1/$2/"),
  ],
  atomic: [
    r("atomic-atoms", "Los átomos no usan componentes de nivel superior, páginas, servicios ni estado.",
      "Atoms do not use higher-level components, pages, services or state.",
      "components/atoms/", "(components/(molecules|organisms|templates)|pages|services|store)/"),
    r("atomic-molecules", "Las moléculas no usan organismos, plantillas, páginas, servicios ni estado.",
      "Molecules do not use organisms, templates, pages, services or state.",
      "components/molecules/", "(components/(organisms|templates)|pages|services|store)/"),
    r("atomic-organisms", "Los organismos no usan plantillas ni páginas.", "Organisms do not use templates or pages.",
      "components/organisms/", "(components/templates|pages)/"),
    r("atomic-templates", "Las plantillas no usan páginas.", "Templates do not use pages.", "components/templates/", "pages/"),
    r("atomic-logica-sin-ui", "Servicios, estado y utilidades no dependen de la UI.", "Services, state and utilities do not depend on the UI.",
      "(services|store|lib)/", "(components|pages)/"),
  ],
  "feature-based": [
    isolated("features", "Una feature no importa otra feature directamente.", "A feature does not import another feature directly."),
    r("shared-independiente", "`shared` no importa de las features ni de `app`.", "`shared` does not import from features or `app`.",
      "shared/", "(features|app)/"),
    r("features-sin-app", "Las features no importan de `app`.", "Features do not import from `app`.", "features/", "app/"),
  ],
  "clean-frontend": [
    r("domain-independiente", "El dominio no depende de ninguna otra capa.", "The domain does not depend on any other layer.",
      "domain/", "(application|infrastructure|presentation|di)/"),
    r("application-sin-detalles", "Los casos de uso no dependen de la infraestructura ni de la UI.",
      "Use cases do not depend on infrastructure or the UI.", "application/", "(infrastructure|presentation|di)/"),
    r("presentation-sin-infrastructure", "La UI usa casos de uso, nunca la infraestructura directamente.",
      "The UI uses use cases, never the infrastructure directly.", "presentation/", "infrastructure/"),
    r("infrastructure-sin-presentation", "La infraestructura no depende de la UI.", "The infrastructure does not depend on the UI.",
      "infrastructure/", "presentation/"),
  ],

  // ── Backend ───────────────────────────────────────────────────────────────
  layered: [
    r("models-independientes", "Los modelos no dependen de ninguna otra capa.", "Models do not depend on any other layer.",
      "models/", "(routes|controllers|services|repositories|middlewares)/"),
    r("repositories-hacia-abajo", "Los repositorios no dependen de servicios, controladores ni rutas.",
      "Repositories do not depend on services, controllers or routes.", "repositories/", "(routes|controllers|services)/"),
    r("services-hacia-abajo", "Los servicios no dependen de controladores ni rutas.", "Services do not depend on controllers or routes.",
      "services/", "(routes|controllers)/"),
    r("controllers-via-services", "Los controladores acceden a los datos a través de servicios, no de repositorios.",
      "Controllers access data through services, not repositories.", "controllers/", "repositories/"),
  ],
  clean: [
    r("domain-independiente", "El dominio no depende de ninguna otra capa.", "The domain does not depend on any other layer.",
      "domain/", "(application|infrastructure|interfaces|config)/"),
    r("application-sin-detalles", "Los casos de uso no dependen de la infraestructura ni de HTTP.",
      "Use cases do not depend on infrastructure or HTTP.", "application/", "(infrastructure|interfaces|config)/"),
    r("interfaces-sin-infrastructure", "Los controladores usan casos de uso, no la infraestructura directamente.",
      "Controllers use use cases, not the infrastructure directly.", "interfaces/", "infrastructure/"),
    r("infrastructure-sin-interfaces", "La infraestructura no depende de la capa HTTP.", "The infrastructure does not depend on the HTTP layer.",
      "infrastructure/", "interfaces/"),
  ],
  hexagonal: [
    r("domain-independiente", "El dominio no depende de la aplicación, los adaptadores ni la configuración.",
      "The domain does not depend on the application, adapters or configuration.", "domain/", "(application|adapters|config)/"),
    r("application-sin-adaptadores", "La aplicación solo conoce puertos, nunca adaptadores.",
      "The application only knows ports, never adapters.", "application/", "(adapters|config)/"),
    r("adaptadores-entrada-sin-salida", "Los adaptadores de entrada usan los puertos, no los adaptadores de salida.",
      "Driving adapters use the ports, not the driven adapters.", "adapters/in/", "adapters/out/"),
    r("adaptadores-salida-sin-entrada", "Los adaptadores de salida no dependen de los de entrada.",
      "Driven adapters do not depend on driving adapters.", "adapters/out/", "adapters/in/"),
  ],
  ddd: [
    r("ddd-domain-independiente", "El dominio de cada contexto no depende de sus otras capas.",
      "Each context's domain does not depend on its other layers.",
      "contexts/([^/]+)/domain/", "contexts/$1/(application|infrastructure|presentation)/"),
    r("ddd-application-sin-detalles", "La aplicación de cada contexto no depende de su infraestructura ni de su presentación.",
      "Each context's application does not depend on its infrastructure or presentation.",
      "contexts/([^/]+)/application/", "contexts/$1/(infrastructure|presentation)/"),
    isolated("contexts", "Los bounded contexts no se importan entre sí (se comunican con eventos o `shared`).",
      "Bounded contexts do not import each other (they communicate through events or `shared`).", "contextos-aislados"),
    r("shared-sin-contextos", "`shared` no depende de ningún contexto.", "`shared` does not depend on any context.", "shared/", "contexts/"),
    r("shared-domain-puro", "Las clases base de dominio no dependen de la infraestructura.",
      "Base domain classes do not depend on infrastructure.", "shared/domain/", "shared/infrastructure/"),
  ],
  "vertical-slice": [
    r("slices-aislados", "Un slice no importa otro slice (cada caso de uso es autocontenido).",
      "A slice does not import another slice (each use case is self-contained).",
      "features/([^/]+)/([^/]+)/", "features/", "features/$1/$2/"),
    r("shared-sin-features", "El código compartido no depende de los slices.", "Shared code does not depend on slices.",
      "shared/", "features/"),
  ],
  "nest-modular": [
    r("common-sin-modulos", "`common` (guards, pipes, filtros…) no depende de los módulos de dominio.",
      "`common` (guards, pipes, filters…) does not depend on domain modules.", "common/", "modules/"),
    r("config-sin-modulos", "La configuración no depende de los módulos de dominio.",
      "Configuration does not depend on domain modules.", "config/", "modules/"),
  ],

  // ── Full stack ────────────────────────────────────────────────────────────
  "next-feature-based": [
    isolated("features", "Una feature no importa otra feature directamente.", "A feature does not import another feature directly."),
    r("ui-generica", "Los componentes genéricos no dependen de features, servidor ni rutas.",
      "Generic components do not depend on features, server or routes.", "components/", "(features|server|app)/"),
    r("lib-isomorfica", "`lib` (cliente y servidor) no depende del servidor, las features ni las rutas.",
      "`lib` (client and server) does not depend on the server, features or routes.", "lib/", "(server|features|app)/"),
    r("server-sin-ui", "El código de servidor no depende de la UI ni de las rutas.",
      "Server code does not depend on the UI or the routes.", "server/", "(features|components|app)/"),
  ],
  "next-clean": [
    r("domain-independiente", "El dominio no depende de ninguna otra capa.", "The domain does not depend on any other layer.",
      "domain/", "(application|infrastructure|presentation|app|di)/"),
    r("application-sin-detalles", "Los casos de uso no dependen de Next.js, la UI ni la infraestructura.",
      "Use cases do not depend on Next.js, the UI or the infrastructure.", "application/", "(infrastructure|presentation|app|di)/"),
    r("presentation-sin-infrastructure", "La UI usa casos de uso, no la infraestructura.",
      "The UI uses use cases, not the infrastructure.", "presentation/", "infrastructure/"),
    r("infrastructure-sin-ui", "La infraestructura no depende de la UI ni de las rutas.",
      "The infrastructure does not depend on the UI or the routes.", "infrastructure/", "(presentation|app)/"),
  ],
  "sveltekit-feature-based": [
    isolated("features", "Una feature no importa otra feature directamente.", "A feature does not import another feature directly."),
    r("ui-generica", "Los componentes genéricos no dependen de features, servidor ni rutas.",
      "Generic components do not depend on features, server or routes.", "components/", "(features|server)/"),
    r("ui-sin-rutas", "Los componentes genéricos no importan de las rutas.", "Generic components do not import from the routes.",
      "components/", "~/src/routes/"),
    r("utils-isomorficas", "`utils` (cliente y servidor) no depende del servidor ni de las features.",
      "`utils` (client and server) does not depend on the server or features.", "utils/", "(server|features)/"),
    r("server-sin-ui", "El código de servidor compartido no depende de la UI ni de las features.",
      "Shared server code does not depend on the UI or features.", "server/", "(features|components)/"),
    r("lib-sin-rutas", "El código de `src/lib` no importa de las rutas.", "Code in `src/lib` does not import from the routes.",
      "~/src/lib/", "~/src/routes/"),
  ],
  "sveltekit-clean": [
    r("domain-independiente", "El dominio no depende de ninguna otra capa.", "The domain does not depend on any other layer.",
      "domain/", "(application|server|presentation)/"),
    r("application-sin-detalles", "Los casos de uso no dependen de SvelteKit, la UI ni la infraestructura.",
      "Use cases do not depend on SvelteKit, the UI or the infrastructure.", "application/", "(server|presentation)/"),
    r("presentation-sin-infrastructure", "Los componentes usan casos de uso, no la infraestructura.",
      "Components use use cases, not the infrastructure.", "presentation/", "server/"),
    r("infrastructure-sin-ui", "La infraestructura no depende de la UI.", "The infrastructure does not depend on the UI.",
      "server/", "presentation/"),
    r("lib-sin-rutas", "El código de `src/lib` no importa de las rutas.", "Code in `src/lib` does not import from the routes.",
      "~/src/lib/", "~/src/routes/"),
  ],
  "astro-feature-based": [
    isolated("features", "Una feature no importa otra feature directamente.", "A feature does not import another feature directly."),
    r("ui-generica", "Los componentes genéricos no dependen de features, servidor, páginas ni layouts.",
      "Generic components do not depend on features, server, pages or layouts.", "components/", "(features|server|pages|layouts)/"),
    r("utils-isomorficas", "`utils` (cliente y servidor) no depende del servidor, las features ni las páginas.",
      "`utils` (client and server) does not depend on the server, features or pages.", "utils/", "(server|features|pages)/"),
    r("server-sin-ui", "El código de servidor no depende de la UI ni de las páginas.",
      "Server code does not depend on the UI or the pages.", "server/", "(features|components|pages|layouts)/"),
  ],
  "astro-clean": [
    r("domain-independiente", "El dominio no depende de ninguna otra capa.", "The domain does not depend on any other layer.",
      "domain/", "(application|infrastructure|presentation|pages|di)/"),
    r("application-sin-detalles", "Los casos de uso no dependen de Astro, la UI ni la infraestructura.",
      "Use cases do not depend on Astro, the UI or the infrastructure.", "application/", "(infrastructure|presentation|pages|di)/"),
    r("presentation-sin-infrastructure", "La UI usa casos de uso, no la infraestructura.",
      "The UI uses use cases, not the infrastructure.", "presentation/", "infrastructure/"),
    r("infrastructure-sin-ui", "La infraestructura no depende de la UI ni de las páginas.",
      "The infrastructure does not depend on the UI or the pages.", "infrastructure/", "(presentation|pages)/"),
  ],
  "react-router-feature-based": [
    isolated("features", "Una feature no importa otra feature directamente.", "A feature does not import another feature directly."),
    r("ui-generica", "Los componentes genéricos no dependen de features, servidor ni rutas.",
      "Generic components do not depend on features, server or routes.", "components/", "(features|\\.server|routes)/"),
    r("utils-isomorficas", "`utils` (cliente y servidor) no depende del servidor, las features ni las rutas.",
      "`utils` (client and server) does not depend on the server, features or routes.", "utils/", "(\\.server|features|routes)/"),
    r("server-sin-ui", "El código de servidor compartido no depende de la UI ni de las rutas.",
      "Shared server code does not depend on the UI or the routes.", "\\.server/", "(features|components|routes)/"),
  ],
  "react-router-clean": [
    r("domain-independiente", "El dominio no depende de ninguna otra capa.", "The domain does not depend on any other layer.",
      "domain/", "(application|\\.server|presentation|routes)/"),
    r("application-sin-detalles", "Los casos de uso no dependen de React Router, la UI ni la infraestructura.",
      "Use cases do not depend on React Router, the UI or the infrastructure.", "application/", "(\\.server|presentation|routes)/"),
    r("presentation-sin-infrastructure", "Los componentes usan casos de uso, no la infraestructura.",
      "Components use use cases, not the infrastructure.", "presentation/", "\\.server/"),
    r("infrastructure-sin-ui", "La infraestructura no depende de la UI ni de las rutas.",
      "The infrastructure does not depend on the UI or the routes.", "\\.server/", "(presentation|routes)/"),
  ],
  "nuxt-feature-based": [
    r("app-sin-server", "El código de `app/` no importa de `server/`: usa la API (`$fetch`).",
      "Code in `app/` does not import from `server/`: use the API (`$fetch`).", "~/app/", "~/server/"),
    r("server-sin-app", "El servidor no depende del código de `app/`.", "The server does not depend on `app/` code.",
      "~/server/", "~/app/"),
    r("shared-independiente", "`shared/` no depende de `app/` ni de `server/`.", "`shared/` does not depend on `app/` or `server/`.",
      "~/shared/", "~/(app|server)/"),
    isolated("features", "Una feature no importa otra feature directamente.", "A feature does not import another feature directly."),
    r("ui-generica", "Los componentes genéricos no dependen de las features.", "Generic components do not depend on features.",
      "components/", "features/"),
  ],
  "nuxt-layers": [
    r("capas-aisladas", "Una capa solo importa de sí misma o de la capa `base`.",
      "A layer only imports from itself or from the `base` layer.", "~/layers/([^/]+)/", "~/layers/", "~/layers/($1|base)/"),
  ],
  "monorepo-basic": [
    isolated("~/apps", "Una app no importa de otra: lo común va en `packages/`.",
      "An app does not import from another: shared code goes in `packages/`.", "apps-aisladas"),
    r("packages-sin-apps", "Los paquetes no dependen de las apps.", "Packages do not depend on the apps.", "~/packages/", "~/apps/"),
  ],
  "monorepo-packages": [
    isolated("~/apps", "Una app no importa de otra: lo común va en `packages/`.",
      "An app does not import from another: shared code goes in `packages/`.", "apps-aisladas"),
    r("packages-sin-apps", "Los paquetes no dependen de las apps.", "Packages do not depend on the apps.", "~/packages/", "~/apps/"),
    r("shared-base", "`packages/shared` no depende de los demás paquetes.", "`packages/shared` does not depend on the other packages.",
      "~/packages/shared/", "~/packages/", "~/packages/shared/"),
  ],
};
