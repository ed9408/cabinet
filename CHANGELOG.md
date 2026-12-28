# Cambios

Todas las versiones publicadas de cabinet. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y las versiones, [SemVer](https://semver.org/lang/es/).

## [0.5.0] - 2026-12-28

Catálogo: siete frameworks nuevos (Fastify, Elysia, SolidJS, Angular, SvelteKit, Astro y React Router),
frontend sin framework, y plantillas de equipo más potentes (compartidas desde git y con frameworks
propios).

### Añadido

- **Frontend sin framework** (`--framework vanilla`): Vite + TypeScript trabajando con el DOM
  directamente, compatible con las cuatro arquitecturas de frontend, el alias `@/`, el código de
  ejemplo, el linter, los tests y `cabinet add`.
- **Plantillas compartidas desde un repositorio git**: `cabinet templates add <url>` instala las
  arquitecturas de un repositorio (de tu equipo, por ejemplo), y `templates update` y
  `templates remove` las actualizan o eliminan. Solo se instala si contiene plantillas válidas, y no
  se ejecuta nada del repositorio.
- **Frameworks personalizados**: una plantilla con `"kind": "framework"` define los archivos base de
  tus proyectos (`cabinet templates init <id> --kind framework`), y se combina con las arquitecturas
  de su tipo, las reglas, el linter, los tests y `cabinet add`.

- **Fastify** (`--framework fastify`): API HTTP con Fastify 5 sobre Bun o Node.js según el gestor,
  compatible con las arquitecturas de backend, el alias `@/`, el código de ejemplo (con su API
  `/users` como plugin de Fastify), el linter, los tests y `cabinet add`.
- **Elysia** (`--framework elysia`): API HTTP con Elysia sobre Bun, compatible con las arquitecturas
  de backend, el alias `@/`, el código de ejemplo, el linter, `bun test` y `cabinet add`.
- **SolidJS** (`--framework solid`): SPA con SolidJS 1.9, Vite y TypeScript, compatible con las
  arquitecturas de frontend, el código de ejemplo, Biome o ESLint (con `eslint-plugin-solid`),
  Vitest y `cabinet add` (en Atomic, componentes de Solid).
- **SvelteKit** (`--framework sveltekit`): full stack con SvelteKit 3 y dos arquitecturas,
  `sveltekit-feature-based` y `sveltekit-clean` (con la infraestructura en `src/lib/server`, que
  SvelteKit protege del navegador). Alias `#lib/` (el sustituto de `$lib` en SvelteKit 3), reglas,
  código de ejemplo con endpoints `+server.ts` en `/api/users`, linter, tests y `cabinet add`.
- **Astro** (`--framework astro`): Astro 7 con `@astrojs/node` para los endpoints y las páginas
  renderizadas en servidor, y dos arquitecturas, `astro-feature-based` y `astro-clean`, con alias `@/`,
  reglas, código de ejemplo (endpoints en `/api/users`), Biome o ESLint (con `eslint-plugin-astro`),
  tests y `cabinet add`.
- **React Router** (`--framework react-router`): React Router 8 en framework mode, con rutas por
  archivos y dos arquitecturas, `react-router-feature-based` y `react-router-clean` (con el código de
  servidor en carpetas `.server/`, que React Router protege del cliente). Alias `~/`, reglas, código de
  ejemplo con rutas de recursos en `/api/users`, linter, tests y `cabinet add`.
- **Angular** (`--framework angular`): Angular 22 (componentes standalone, signals y sin zone.js),
  compatible con las arquitecturas de frontend, el alias `@/` hacia `src/app`, el código de ejemplo,
  Biome o ESLint (con `angular-eslint`), tests con Vitest y `cabinet add` (en Atomic, componentes
  standalone).

### Corregido

- Las plantillas personalizadas no aceptaban elementos de `cabinet add` sin `path` ni archivos por
  framework (`frameworks`), aunque la documentación de la 0.4.0 los describía.

## [0.4.0] - 2026-12-18

Trabajar sobre proyectos existentes: cabinet ya no solo arranca proyectos, también los hace crecer
con la estructura de su arquitectura.

### Añadido

- **`cabinet add <elemento> <nombre>`**: añade a un proyecto existente una feature, página, widget,
  entidad, bounded context, slice, módulo de NestJS, capa de Nuxt o paquete de monorepo con la
  estructura de su arquitectura (carpetas con README y API pública). En NestJS crea el módulo, el
  controlador y el servicio, y lo registra en `AppModule`. Lee la arquitectura de `cabinet.json`; en
  un monorepo elige la app (`--app web|api`). Con asistente, `--dry-run` y autocompletado.
- `cabinet add resource <nombre>` en las arquitecturas por capas (Capas/MVC, Clean, Hexagonal,
  Clean frontend y Clean de Next.js): un archivo por capa con un esqueleto tipado (entidad, contrato
  del repositorio, caso de uso o servicio, repositorio en memoria y controlador), ya conectado
  respetando las capas.
- `cabinet add atom|molecule|organism|template <nombre>` en Atomic Design: un componente de React,
  Vue o Svelte con su `index.ts`.
- El `ARCHITECTURE.md` generado lista los elementos que se pueden añadir.
- Las plantillas personalizadas pueden definir sus propios elementos (`elements`).

## [0.3.0] - 2026-12-17

Más valor en el proyecto generado: la arquitectura ya no solo se describe, también se cumple.

### Añadido

- **Reglas de dependencias entre capas**: cada proyecto incluye las reglas de su arquitectura (por
  ejemplo, que `domain` no importe de `infrastructure`, que una feature no importe otra, o que en FSD
  cada capa solo use las inferiores), comprobadas con dependency-cruiser mediante
  `check:architecture`, que falla si se incumplen (útil en CI). Activadas por defecto (`--no-rules`).
  Las plantillas personalizadas también pueden definir reglas.
- **Código de ejemplo por capa** (`--with-examples`): un caso "usuarios" resuelto según cada
  arquitectura. En backend incluye una API real (`POST /users`, `GET /users/:id`) conectada a Bun,
  Node, Hono, Express o NestJS; en frontend, entidad, cliente HTTP y un store para React, Vue o
  Svelte; en Next y Nuxt, una API en `/api/users`.
- **Linter y formateador** (`--lint biome|eslint`): Biome, o ESLint + Prettier configurado para cada
  framework, con los scripts `lint` y `format`.
- **Tests** (`--tests`) con el runner de cada ecosistema: `bun test`, `node --test`, Vitest o Jest.
- **Alias de imports `@/`** hacia la carpeta de código, configurado en cada herramienta.
- **`cabinet.json` y `cabinet new --from`**: cada proyecto guarda las elecciones con las que se
  generó, para crear otros iguales.
- Preferencias nuevas: `rules`, `examples`, `lint` y `tests`.

### Corregido

- Homebrew: la instalación o actualización fallaba con `exec failed (EACCES)` al generar el
  autocompletado. La fórmula de la 0.2.0 ya se corrigió en el tap.

## [0.2.0] - 2026-12-15

Mejoras de experiencia de uso.

### Añadido

- **`cabinet config`**: preferencias guardadas en `~/.cabinet/config.json` (`pm`, `git`, `install`,
  `commit`, `lang`, `updates`), con editor interactivo y `list`/`get`/`set`/`unset`/`path`. En
  `cabinet new` son el valor preseleccionado; con `-y` se usan directamente.
- **Commit inicial**: si se inicializa git, el asistente pregunta si crear el commit inicial
  (`--commit`/`--no-commit`). Se hace tras instalar dependencias, para incluir el lockfile.
- **`cabinet doctor`**: diagnóstico del entorno (versión, método de instalación, runtimes, gestores
  de paquetes, git, preferencias y plantillas). No muestra tu correo de git.
- **Autocompletado** para bash, zsh, fish y PowerShell (`cabinet completion <shell>`), con
  sugerencias que respetan la compatibilidad framework → arquitectura y tus plantillas. Homebrew lo
  instala automáticamente.
- **`cabinet upgrade`** y aviso de nueva versión (como mucho una consulta al día): actualiza según
  cómo instalaste cabinet (Homebrew, npm/pnpm/bun, o el ejecutable del script, verificando su checksum).

### Cambiado

- El asistente solo ofrece los gestores de paquetes instalados, y el gestor por defecto es el
  primero disponible (bun → npm → pnpm) en lugar de `bun` siempre. Un `--pm` no instalado con
  `--install` falla antes de generar nada.

## [0.1.0] - 2026-12-14

Primera versión.

### Añadido

- Asistente interactivo y modo no interactivo (`cabinet new`, `list`, `templates`).
- Catálogo frontend (React, Vue, Svelte), backend (Bun y Node sin framework, Hono, Express, NestJS)
  y full stack (Next.js, Nuxt, monorepo), con arquitecturas compatibles por tipo y framework.
- Plantillas de arquitectura personalizadas.
- Interfaz y documentación generada en español o inglés según el sistema.
- Ejecutables para macOS, Linux y Windows; paquete npm `cabinet-cli`; instaladores y Homebrew.

[0.5.0]: https://github.com/ed9408/cabinet/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/ed9408/cabinet/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/ed9408/cabinet/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/ed9408/cabinet/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/ed9408/cabinet/releases/tag/v0.1.0
