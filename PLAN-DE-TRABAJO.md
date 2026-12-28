# Plan de trabajo — cabinet

TUI/CLI en Bun que genera proyectos frontend, backend o fullstack a partir de una
arquitectura compatible con el tipo de proyecto y el framework elegido.

## Resumen de fases

| Fase | Estado | Cierre |
| --- | --- | --- |
| F0 Preparación | ✅ Completada | 2026-12-14 |
| F1 Núcleo | ✅ Completada | 2026-12-14 |
| F2 Catálogo | ✅ Completada | 2026-12-14 |
| F3 CLI/TUI | ✅ Completada | 2026-12-14 |
| F4 Plantillas de usuario | ✅ Completada | 2026-12-14 |
| F5 Distribución | ✅ Completada (v0.1.0 publicada) | 2026-12-14 |
| F6 Backend sin framework | ✅ Completada | 2026-12-14 |
| F7 Idioma (es/en) | ✅ Completada | 2026-12-14 |
| F8 v0.2 Experiencia de uso | ✅ Completada y publicada (v0.2.0) | 2026-12-15 |
| F9 v0.3 Más valor en el proyecto generado | ✅ Completada y publicada (v0.3.0) | 2026-12-17 |
| F10 v0.4 Trabajar sobre proyectos existentes | ✅ Completada y publicada (v0.4.0) | 2026-12-18 |
| F11 v0.5 Catálogo | 🟡 Mejoras hechas; se publicará junto con F12 | — |
| F12 Nuevos frameworks | 🟡 En curso (3 de 7) | — |

## Fases e hitos

### F0 — Preparación

- [x] H0.1 PLAN-DE-TRABAJO.md (2026-12-14)
- [x] H0.2 Dependencias y scripts (`@clack/prompts`, `picocolors`, `zod`) (2026-12-14)
- [x] H0.3 Estructura `src/` (2026-12-14)

### F1 — Núcleo

- [x] H1.1 Tipos (`src/core/types.ts`) (2026-12-14)
- [x] H1.2 Registro y compatibilidad (`src/core/registry.ts`) (2026-12-14)
- [x] H1.3 Generador (plan en memoria, escritura, dry-run) y vista en árbol (2026-12-14)
- [x] H1.4 Tests del núcleo: matriz con todas las combinaciones válidas (2026-12-14)

### F2 — Catálogo

- [x] H2.1 Frameworks: React, Vue, Svelte, Hono, Express, NestJS, Next.js, Nuxt, Monorepo (2026-12-14)
- [x] H2.2 Arquitecturas frontend: FSD, Atomic, Feature-based, Clean (2026-12-14)
- [x] H2.3 Arquitecturas backend: Capas/MVC, Clean, Hexagonal, DDD, Vertical Slice, NestJS modular (2026-12-14)
- [x] H2.4 Arquitecturas fullstack: Next (feature-based, clean), Nuxt (feature-based, layers), Monorepo (básico, paquetes) (2026-12-14)

### F3 — CLI/TUI

- [x] H3.1 `cabinet new` no interactivo (2026-12-14)
- [x] H3.2 Asistente interactivo (2026-12-14)
- [x] H3.3 `cabinet list` (2026-12-14)
- [x] H3.4 `git init` e instalación de dependencias opcionales (2026-12-14)
- [x] H3.5 Banner en ASCII Art (asistente y `--help`) con degradado de color, lema traducido y alternativas para terminales estrechas o sin Unicode (2026-12-14)

### F4 — Plantillas de usuario

- [x] H4.1 Carga y validación (`~/.cabinet/templates/*.json`, mensajes de zod en español) (2026-12-14)
- [x] H4.2 Comando `cabinet templates` (list, path, init, validate) (2026-12-14)

### F5 — Distribución

- [x] H5.1 Build multiplataforma (`bun run build`: darwin/linux x64+arm64, windows x64 + checksums) (2026-12-14)
- [x] H5.2 Paquete npm `cabinet-cli` (bundle `--target=node`) (2026-12-14)
- [x] H5.3 `install.sh` (probado en local con verificación de checksum) / `install.ps1` (sin probar en Windows) (2026-12-14)
- [x] H5.4 Plantilla y generador de la fórmula de Homebrew (2026-12-14)
- [x] H5.5 Workflows de CI y release (GitHub Actions) (2026-12-14)
- [x] H5.6 README (2026-12-14). Reorganizado: README = manual de uso; CONTRIBUTING.md = desarrollo y publicación; ROADMAP.md = mejoras futuras (2026-12-14)
- [x] H5.7 Primera publicación v0.1.0 (2026-12-14): release de GitHub con 5 ejecutables + checksums, fórmula en `ed9408/homebrew-cabinet` instalador verificado contra la release real, `brew install` verificado por el usuario y `cabinet-cli@0.1.0` publicado en npm con provenance.

### F6 — Backend sin framework

- [x] H6.1 Framework `bun` (Bun.serve) y `node` (node:http + TypeScript nativo de Node ≥ 22.18) (2026-12-14)
- [x] H6.2 Detección de runtimes instalados; el asistente solo sugiere los disponibles y `list` marca los no detectados (2026-12-14)
- [x] H6.3 Tests de filtrado y compatibilidad; smoke test de build y arranque (Bun) (2026-12-14)
- [x] H6.4 Express y Hono adaptan scripts, dependencias y tsconfig al runtime: Bun con `--pm bun`, Node.js con npm/pnpm (Hono usa `@hono/node-server`) (2026-12-14)
- [x] H6.5 NestJS sobre Bun con `--pm bun` (`nest start --watch --exec bun`, `bun dist/main.js`) y `WrapperType<T>` en `src/common/types/` (2026-12-14)

### F7 — Idioma de la aplicación (es/en)

- [x] H7.1 Detección: cualquier variante de español → español; si no, inglés. Forzable con `CABINET_LANG` (2026-12-14)
- [x] H7.2 Mensajes de la CLI/TUI en `src/i18n/{es,en}.ts`, con claves comprobadas por tipos (2026-12-14)
- [x] H7.3 Catálogo y documentación generada (READMEs, ARCHITECTURE.md) en ambos idiomas; plantillas de usuario admiten `{ es, en }` (2026-12-14)

### F8 — v0.2 Experiencia de uso (ver ROADMAP.md)

Entrega acordada: una mejora a la vez, revisada antes de seguir.

- [x] H8.1 Detectar gestores de paquetes instalados: el asistente solo ofrece los disponibles (avisa de los que faltan) y preselecciona el primero de bun → npm → pnpm; `--pm` no instalado genera con aviso, y con `--install` falla antes de escribir nada (2026-12-15)
- [x] H8.2 Preferencias guardadas en `~/.cabinet/config.json` (`pm`, `git`, `install`, `lang`): `cabinet config` (editor interactivo, `list/get/set/unset/path`); en `new` son el valor preseleccionado y con `-y` se usan directamente; los flags tienen prioridad; idioma: `CABINET_LANG` → `lang` → sistema; carpeta de datos configurable con `CABINET_HOME` (2026-12-15)
- [x] H8.3 Commit inicial: el asistente pregunta siempre que se inicializa git; `--commit`/`--no-commit` y preferencia `commit`; se hace tras instalar (incluye el lockfile); mensaje `chore: estructura inicial (<framework> + <arquitectura>) generada con cabinet`; si falla (p. ej. git sin identidad) avisa con la causa y cómo hacerlo a mano, sin abortar (2026-12-15)
- [x] H8.4 `cabinet doctor`: versión, plataforma y método de instalación (Homebrew/script/npm/fuente, base para `upgrade`), idioma y su origen, runtimes (Node ≥ 22.18), gestores, git e identidad (sin mostrar el correo), preferencias y plantillas con sus errores; resumen de avisos (2026-12-15)
- [x] H8.5 Autocompletado: `cabinet completion <bash|zsh|fish|powershell>`; los scripts consultan `cabinet __complete` (sin listas fijas: respeta compatibilidades y plantillas de usuario, con descripciones en zsh/fish/PowerShell); Homebrew los instala automáticamente; bash 3.2 y zsh probados en local (zsh también interactivo), fish y PowerShell en la CI (2026-12-15)
- [x] H8.6 Aviso de nueva versión (una consulta al día como máximo, en paralelo al comando; solo en terminal; `updates`/`CABINET_NO_UPDATE_CHECK` para desactivarlo) y `cabinet upgrade [--check]` según el método de instalación: `brew upgrade`, `npm`/`pnpm`/`bun add -g`, npx/bunx (nada que hacer), o descarga + checksum + reemplazo atómico del ejecutable (probado de extremo a extremo: un binario compilado se actualizó a sí mismo) (2026-12-15)
- [x] H8.7 Publicar v0.2.0 (2026-12-15): tag sobre `73ecc7d`; release de GitHub con 5 ejecutables y notas desde `CHANGELOG.md`; fórmula de Homebrew 0.2.0 con autocompletado; instalador verificado contra la release real (`cabinet --version` 0.2.0, `completion`, `upgrade --check`). npm: `cabinet-cli@0.2.0` publicado (`latest`, provenance, 4 archivos) tras la revisión en npmjs.com (como en INC-013). **Excepción acordada con el usuario, solo esta vez:** se publicó con la CI en verde en Windows y Ubuntu, sin macOS (GitHub no asignó equipo macOS en dos intentos; código verificado en macOS en local).

### F9 — v0.3 Más valor en el proyecto generado (ver ROADMAP.md)

Decisiones del usuario: reglas de capas con dependency-cruiser, activadas por defecto y desactivables; los extras ofrecen Biome y ESLint + Prettier; entrega de una mejora a la vez.

- [x] H9.1 Alias de imports `@/` → `srcDir`: Vite (React/Vue/Svelte), Next y Nuxt (de serie), Bun (nativo), Hono/Express en Node (`tsc-alias` al compilar; imports con `.js`). NestJS y Node sin framework usan rutas relativas (motivo en su ARCHITECTURE.md, INC-019). Sección "Imports" en ARCHITECTURE.md con un ejemplo real de la arquitectura. Verificado compilando y ejecutando proyectos reales; Node real en la CI (2026-12-17)
- [x] H9.2 Generación reproducible: `cabinet.json` en la raíz de cada proyecto (versión de cabinet, nombre, framework, arquitectura, gestor, web/api y plantillas personalizadas usadas) y `cabinet new [nombre] --from <archivo>` (flags > archivo > preferencias); errores claros para archivo inexistente, JSON roto, campos inválidos o plantilla personalizada ausente; avisos para versiones más nuevas y campos desconocidos. Adelanta el `cabinet.json` previsto para la v0.4 (2026-12-17)
- [x] H9.3 Reglas de dependencias entre capas con dependency-cruiser: reglas propias de las 18 arquitecturas (`src/catalog/rules.ts`) + aviso de ciclos; `.dependency-cruiser.json` y script `check:architecture`; sección en ARCHITECTURE.md; activadas por defecto (`--no-rules`, preferencia `rules`, guardado en `cabinet.json`); monorepo: reglas entre apps/paquetes y luego las de cada app; plantillas de usuario con reglas. Verificado con 60 casos permitido/prohibido + proyectos base sin falsos positivos, en proyectos reales también con `.vue`, `.svelte` y alias `@/`; 46 casos permanentes en `tests/rules.test.ts` (2026-12-17)
- [x] H9.4 Código de ejemplo por capa (`--with-examples`): caso "usuarios" en las 14 arquitecturas no monorepo (lógica en TS puro; en backend, adaptador HTTP de cada framework montado en el punto de entrada con `POST /users` y `GET /users/:id`; frontend con store compatible con React/Vue/Svelte; Next/Nuxt con API en `/api/users`); imports adaptados a cada framework; se pregunta (No por defecto), flags, preferencia `examples` y `cabinet.json`. Verificado con 52 proyectos reales (compilan, cumplen sus reglas y la API responde 201/200/404/400) con `scripts/verify-examples.ts`; Node real en la CI. La primera pasada encontró que el adaptador de Bun no compilaba (`req.json()` es `unknown`), corregido (2026-12-17)
- [x] H9.5 Extras (alcance elegido por el usuario: linter y tests; Docker, CI, `.env.example` y EditorConfig pasan al roadmap): `--lint biome|eslint|none` (Biome; ESLint + Prettier con la configuración de cada framework) y `--tests` con el runner de cada ecosistema (bun test, node --test, Vitest, Jest), con test del caso real si hay ejemplos; se pregunta en el asistente (nada marcado por defecto); tras instalar se aplica el formato. Verificado con 30 proyectos (`scripts/verify-extras.ts`: format, lint, test, build y reglas); la primera pasada encontró que Vitest no resolvía el alias `@/` fuera de Vite y que Biome no aceptaba los decoradores en parámetros de NestJS, ambos corregidos (2026-12-17)
- [x] H9.6 Publicar v0.3.0 (2026-12-17): CI en verde en Linux, Windows y "macOS (ARM o Intel)" (primera publicación con el nuevo esquema, sin excepciones); tag sobre `bf263fc`; release de GitHub con 5 ejecutables y notas del CHANGELOG; fórmula de Homebrew 0.3.0 (con el `chmod` de INC-018 y autocompletado); instalador verificado contra la release real. npm: `cabinet-cli@0.3.0` publicado (`latest`, provenance, 4 archivos) tras la revisión en npmjs.com (como en INC-013).

### F10 — v0.4 Trabajar sobre proyectos existentes (ver ROADMAP.md)

Decisiones del usuario (2026-12-18): `cabinet add` genera carpetas con README y una API pública (`index.ts`; en NestJS, el módulo real registrado en AppModule), no código por capa; entrega por partes, revisada antes de seguir: primero las arquitecturas por slices, después `add resource` para las arquitecturas por capas horizontales.

- [x] H10.1 `cabinet add <elemento> <nombre>` para arquitecturas por slices (2026-12-18): elementos en `src/catalog/elements.ts` — FSD (`page`, `widget`, `feature`, `entity`), feature-based de frontend, Next y Nuxt (`feature`), DDD (`context`), vertical slice (`slice`, nombre `<área>/<slice>`), NestJS modular (`module`: módulo, controlador y servicio, registrado en `AppModule` con el import ordenado y el decorador partido si supera 100 columnas; si no reconoce el archivo, crea el módulo y explica cómo registrarlo), Nuxt layers (`layer`) y monorepo (`package` con su package.json). Busca `cabinet.json` hacia arriba; nombres en kebab-case; si el elemento existe no escribe nada; en monorepo elige la app por el elemento, la carpeta actual o `--app web|api`; asistente, `--dry-run`, `-y` y autocompletado (elementos del proyecto actual). Sección "Añadir elementos" en ARCHITECTURE.md; las plantillas de usuario pueden declarar `elements`. 18 tests en `tests/add.test.ts` (cada elemento en cada framework compatible). Verificado con 20 proyectos reales (`scripts/verify-add.ts`: Biome y ESLint; lint sin formatear antes, test, build y reglas; en FSD, un import entre dos features añadidas hace fallar `check:architecture`). La primera pasada encontró que en NestJS con Biome la línea de `@Module` superaba 100 columnas tras añadir dos módulos, corregido. Asistente probado en una pseudo-terminal.
- [x] H10.2 Arquitecturas por capas y Atomic (2026-12-18). Decisiones del usuario: `resource` genera un esqueleto tipado sin lógica ni rutas HTTP; Atomic genera un componente real del framework. `cabinet add resource <nombre>` en Capas/MVC (modelo, repositorio en memoria, servicio y controlador independiente del framework), Clean (entidad, contrato, caso de uso, repositorio en memoria y controlador), Hexagonal (modelo, puertos de entrada y salida, servicio, adaptador de persistencia y adaptador HTTP), Clean frontend (con repositorio HTTP) y Next clean; el comentario de cada archivo explica cómo conectarlo en `config/`/`di/`. `cabinet add atom|molecule|organism|template <nombre>` crea `Nombre.tsx`/`.vue`/`.svelte` + `index.ts`. Elementos sin carpeta raíz (`path` opcional) y archivos por framework (`frameworks`), también en plantillas de usuario. Nombres: en Vue, dos palabras (`vue/multi-word-component-names`); se rechazan los que tapan un global (`map` → `Map`). Los imports reescritos como relativos se reordenan como Biome (`sortImports`) y, con Biome, el `<script>` de .vue/.svelte va sin sangría. De paso se corrigió un fallo latente de H10.1: el controlador de NestJS usaba el nombre como identificador (`cabinet add module delete` generaba `private readonly delete`). 23 tests en `tests/add.test.ts`. Verificado con 40 proyectos reales (`scripts/verify-add.ts`); la primera pasada encontró que Biome y Prettier discrepan en la sangría del `<script>` de Svelte, corregido según el linter del proyecto.
- [x] H10.3 Publicar v0.4.0 (2026-12-18): CI en verde en Linux, Windows y "macOS (ARM o Intel)" (pasó Intel; ARM no recibió equipo y se canceló sin ejecutar ningún paso, el caso previsto en INC-021); tag sobre `609854e`; release de GitHub con 5 ejecutables y notas del CHANGELOG; fórmula de Homebrew 0.4.0 (con el `chmod` de INC-018); instalador verificado contra la release real (`--version` 0.4.0, `cabinet add` y `upgrade --check`). npm: `cabinet-cli@0.4.0` aceptado con provenance (4 archivos); pendiente de la revisión de npmjs.com (como en INC-013), `latest` aún en 0.3.0 al cerrar el hito.

### F11 — v0.5 Catálogo (ver ROADMAP.md)

Decisiones del usuario (2026-12-18): entran el frontend sin framework, las plantillas compartidas desde un repositorio git y los frameworks personalizados; los nuevos frameworks (Angular, SolidJS, Fastify, Elysia, SvelteKit, Astro, React Router) y el tipo móvil pasan a la v0.6 por volumen de trabajo. Entrega de una mejora a la vez, revisada antes de seguir.

- [x] H11.1 Frontend sin framework (2026-12-18): framework `vanilla` (Vite + TypeScript, `src/main.ts` con el DOM, sin dependencias de UI), compatible con FSD, Atomic, feature-based y Clean frontend; alias `@/` por `vite.config.ts` (que ahora admite no tener plugin, con salida idéntica en el resto), ESLint con globales de navegador, Vitest y Biome; en Atomic, `cabinet add` crea un componente como función que devuelve un `HTMLElement`; se ofrece también como `apps/web` de un monorepo. Verificado con 8 proyectos reales (`verify-extras` con FSD y Clean frontend; `verify-add` con FSD y Atomic; Biome y ESLint) y un monorepo con `apps/web` sin framework (build y reglas).
- [x] H11.2 Plantillas compartidas desde un repositorio git (2026-12-18): `cabinet templates add <url> [--name] [--ref]` clona con `--depth 1` en `~/.cabinet/templates/<nombre>/` (primero en una carpeta temporal; solo se instala si hay al menos una plantilla válida, y si no, no deja restos); se leen los JSON de la raíz y de `templates/` (sin `package.json`, `tsconfig*.json`…); `templates update [nombre]` (`git pull --ff-only`), `templates remove <nombre>` y `templates list` con repositorios, URL y commit. Seguridad: las plantillas son solo datos; la URL va tras `--` y sin shell; `GIT_TERMINAL_PROMPT=0` para que un repositorio privado sin credenciales falle en vez de esperar. Aviso si dos plantillas usan el mismo id. Autocompletado de subcomandos, `--name`/`--ref` y repositorios instalados. 7 tests con repositorios git locales; probado también por HTTPS contra GitHub (repositorio sin plantillas rechazado sin restos; repositorio inexistente falla en 0,5 s).
- [x] H11.3 Frameworks personalizados (2026-12-18): plantillas con `"kind": "framework"` (`id`, `name`, `description`, `type`, `srcDir`, `pathAlias`, `files` con `package.json` obligatorio y válido; variables `{{projectName}}`, `{{packageName}}`, `{{pm}}`; README generado si falta); `cabinet templates init <id> --kind framework` (backend con tsx), `list` y `validate` los distinguen. Se cargan antes que las arquitecturas, que pueden limitarse a ellos; sustituyen a uno interno con aviso. Extras genéricos por tipo (ESLint de navegador o Node, Vitest con alias); `cabinet.json` los registra en `customTemplates`; `cabinet add` da un error claro si un elemento no tiene archivos para el framework. De paso se corrigió un fallo de la 0.4.0: el esquema de `elements` no aceptaba elementos sin `path` ni `frameworks` por archivo, aunque el README los documentaba (INC-023). 12 tests nuevos. Verificado con proyectos reales: el framework de ejemplo con Clean, ejemplos, Biome y tests (instala, lint, test, build y reglas, también tras `cabinet add resource`), y un framework de frontend con Vite, FSD y ESLint (lint, test, build y reglas).
- [ ] H11.4 Publicar v0.5.0. **Pospuesto por decisión del usuario (2026-12-18):** la v0.4.0 se publicó hace poco; los cambios quedan en "Sin publicar" del CHANGELOG. Se publicará junto con los nuevos frameworks (F12, decisión del 2026-12-28).

### F12 — Nuevos frameworks (ver ROADMAP.md, v0.6)

Decisiones del usuario (2026-12-28): la próxima versión publicada incluirá lo hecho en F11 y los nuevos frameworks, para no publicar cada mejora por separado (TypeScript 7.1, el tipo móvil y la distribución quedan fuera). Orden: backend primero (Fastify, Elysia), después SolidJS, los full stack (SvelteKit, Astro, React Router) y Angular al final. Entrega de un framework a la vez, revisada antes de seguir.

- [x] H12.1 Fastify (2026-12-28): Fastify 5 con `serverProject` (Bun con `--pm bun`, Node.js con npm/pnpm, alias `@/` con `.js` y `tsc-alias` en Node); adaptador de ejemplo como plugin de Fastify registrado con el prefijo `/users`; `bun test` con Bun y Vitest con Node. Verificado con 18 proyectos reales: las 5 arquitecturas de backend con ejemplos sobre Bun y sobre Node (build, reglas y API: 201, 200, 404, 400), extras con Biome y ESLint, y `cabinet add` (`resource` en Hexagonal, `context` en DDD). Nuevo paso de CI "Fastify sobre Node.js" con Node real (build, arranque de `dist/` y API de ejemplo), porque en local los proyectos de Node se ejecutan con Bun (INC-002).
- [x] H12.2 Elysia (2026-12-28): solo sobre Bun (`runtime: "bun"`, como el servidor sin framework: el asistente lo ofrece si Bun está instalado y los scripts usan Bun aunque se instale con npm/pnpm); Elysia 1.4; adaptador de ejemplo como instancia de Elysia con prefijo `/users`; `bun test`. Decisión: sin Node, porque Elysia está pensado para Bun y su adaptador de Node no se puede verificar aquí (INC-002). La verificación encontró que Elysia responde `[object Object]` como texto plano al devolver instancias de clase (las entidades `User` de Clean, Hexagonal y DDD, que tienen `toJSON()`): el adaptador responde con `Response.json`, que sí lo usa. Verificado con 14 proyectos reales: las 5 arquitecturas con ejemplos instaladas con bun y con npm (build, reglas y API: 201, 200, 404, 400), extras con Biome y ESLint, y `cabinet add resource` en Capas.
- [x] H12.3 SolidJS (2026-12-28): SPA con Solid 1.9, Vite y `vite-plugin-solid` (Solid 2 aún sin compilador estable, INC-024); alias `@/`; ESLint con `eslint-plugin-solid` (configuración de TypeScript); componente de Atomic en `.tsx` con `props` sin desestructurar y `class`; los archivos de elementos con `frameworks` explícito ya no se reasignan por su extensión (un `.tsx` es de React solo si no se indica otra cosa); Vitest con `happy-dom` (INC-025). Verificado con 8 proyectos reales (extras con FSD y Clean frontend; `cabinet add` con feature-based y Atomic; Biome y ESLint): lint, test, build y reglas.
- [ ] H12.4 SvelteKit.
- [ ] H12.5 Astro.
- [ ] H12.6 React Router (framework mode).
- [ ] H12.7 Angular.

## Verificación realizada (2026-12-14)

- `bun test`: 16 tests en verde; recorren todas las combinaciones tipo × framework × arquitectura (incluidas las del monorepo).
- `bun check`: sin errores de tipos.
- Smoke test: se generó un proyecto por framework (9) con `--install` y `bun run build` terminó bien en todos.
- Asistente interactivo probado en una pseudo-terminal; binario `cabinet-darwin-arm64` probado con `new --git`.
- F6/F7: 34 tests en verde (detección de idioma, traducciones completas, filtrado por runtime). Proyectos `bun`, `node` y monorepo con API `node` compilados; el servidor `bun` responde en `/health`. Asistente probado en español (`CABINET_LANG=es`) ocultando `node`.

- CI en GitHub (2026-12-14, run 49429251949): ✅ macOS, Linux y Windows — tipos, tests, bundle npm con Node real, arranque del proyecto `node` sin framework y de Hono sobre Node. Cierra la verificación pendiente de INC-002, INC-006 e INC-008.

## Registro de incidencias

| ID | Fecha | Descripción | Resolución |
| --- | --- | --- | --- |
| INC-001 | 2026-12-14 | El nombre `cabinet` ya existe en npm (servidor de archivos estáticos). | El paquete se publica como `cabinet-cli`; el binario sigue llamándose `cabinet`. |
| INC-002 | 2026-12-14 | La máquina de desarrollo no tiene `node` ni `npm`; no se puede probar el bundle npm con Node localmente. | Se probó con `bun dist/npm/cli.js`; la prueba con Node se hace en CI (`ci.yml`, `release.yml`). |
| INC-003 | 2026-12-14 | TypeScript 7 (`latest`) no expone la API JS que usan vue-tsc, svelte-check, Next y Nest CLI. | Los proyectos generados fijan `typescript: ^6.0.0`. Revisar cuando esas herramientas soporten TS 7. |
| INC-004 | 2026-12-14 | `resolveLayerPath("../x", "src")` se normalizaba a `x` en vez de rechazarse (detectado por los tests). | Se rechaza `..` antes de unir con `srcDir`. |
| INC-005 | 2026-12-14 | Los ejecutables pesan 85–110 MB porque incluyen el runtime de Bun. | Aceptado (limitación de `bun build --compile`). Si importa el tamaño, el paquete npm (~350 KB) es la alternativa. |
| INC-006 | 2026-12-14 | El proyecto `node` sin framework no se puede ejecutar aquí con Node real (ver INC-002); además, `bun run` inyecta un `node` falso en el PATH que engañaba a la detección. | La detección descarta ese `node` comprobando `process.versions.bun`. El arranque con Node real se verifica en `ci.yml`. |
| INC-007 | 2026-12-14 | El equipo de desarrollo tiene `LANG=en_US.UTF-8`, así que la CLI se muestra en inglés aunque el usuario hable español. | Es el comportamiento acordado. Usar `CABINET_LANG=es` para forzar español. |
| INC-008 | 2026-12-14 | Express estaba etiquetado y configurado solo para Node.js y Hono solo para Bun; con Bun y sin Node, los scripts de Express dependían del `node` falso que inyecta `bun run` y fallaban fuera de él (Docker, systemd, depurador). | El runtime se deriva del gestor de paquetes. Probado en local: variantes Bun arrancan sin Node desde `src/` y `dist/`; variantes Node compilan. Arranque con Node real verificado en `ci.yml`. |
| INC-009 | 2026-12-14 | NestJS sobre Bun: ejecutar el TypeScript directamente con Bun (`bun src/main.ts`, `bun --watch`, `bun build`) falla con dependencias circulares + `forwardRef` (`ReferenceError: Cannot access 'X' before initialization`), porque Bun emite `design:paramtypes` como referencia ESM directa. Compilado con `tsc` (CommonJS) funciona. DI por constructor, tokens con interfaces y ValidationPipe con conversión implícita funcionan en todos los modos. | Resuelto (H6.5): con `--pm bun`, `dev: nest start --watch --exec bun`, `build: nest build`, `start: bun dist/main.js`; se genera `WrapperType<T>` en `src/common/types/` para quien ejecute con Bun directamente. Probado de extremo a extremo con un ciclo A↔B: los scripts generados funcionan sin `WrapperType`; `bun src/main.ts` falla sin él y funciona con él. |
| INC-010 | 2026-12-14 | Al sustituir `OWNER` por el usuario de GitHub (`ed9408`) con un reemplazo global, la variable de GitHub Actions `${GITHUB_REPOSITORY_OWNER}` de `release.yml` quedó como `${GITHUB_REPOSITORY_ed9408}` (inexistente): la actualización de la fórmula de Homebrew habría fallado en la primera release. También se alteraron textos de ayuda que describían el formato `usuario/repositorio`. | Restaurada la variable y los textos de ayuda. Verificado que no quedan `OWNER` ni variables `GITHUB_*` alteradas. |
| INC-011 | 2026-12-14 | La primera ejecución de CI avisó de que `actions/checkout@v4` y `actions/setup-node@v4` usan Node 20, obsoleto en los runners de GitHub (se forzaban a Node 24). | Actualizadas a `checkout@v7` y `setup-node@v7`. Revisados los cambios incompatibles (caché automática solo con npm + `packageManager`; v7 ya no exporta un `NODE_AUTH_TOKEN` de relleno): no afectan, porque no declaramos `packageManager` y la publicación define `NODE_AUTH_TOKEN` explícitamente. |
| INC-012 | 2026-12-14 | Revisión previa a la release: `package.json` no tenía el campo `repository`. `npm publish --provenance` exige que `repository.url` coincida con el repositorio de GitHub que publica; sin él, npm rechaza la publicación. | Añadidos `repository`, `homepage`, `bugs` y `author`. Verificado con `bun pm pack --dry-run`: el paquete contiene solo package.json, LICENSE, README.md y dist/npm/cli.js. |
| INC-013 | 2026-12-14 | Tras `npm publish`, `cabinet-cli` aparece en el registro solo con un placeholder `0.0.0-stage` ("submitted for review and is awaiting a staged release"); la 0.1.0 aún no se puede instalar. El log de publicación confirma que npm la aceptó, con provenance firmada. | Resuelto: tras la revisión en npmjs.com, `latest` apunta a `0.1.0` (bin `cabinet`, provenance y `repository` correctos). En futuras versiones, contar con este paso de revisión de npm tras el workflow. |
| INC-014 | 2026-12-15 | Autocompletado de bash: en bash 3.2 (el de macOS), `"${COMP_WORDS[@]:1:n}"` con `IFS` cambiado junta todas las palabras en una, así que fallaba cualquier completado con más de una palabra escrita. Detectado al probar con el bash real. | Las palabras se copian a un array antes de cambiar `IFS`. Cubierto por un test que ejecuta el script con el bash del sistema. |
| INC-015 | 2026-12-15 | CI de la v0.2.0 en rojo en Windows (5 tests del commit inicial): para aislar git, los tests usaban `GIT_CONFIG_GLOBAL=os.devNull`, que en Windows es `\\.\nul` y git no lo acepta; además un test superó el límite de 5 s de `bun test`. Ubuntu y macOS quedaron cancelados por `fail-fast`. Era un problema de los tests, no de cabinet. | `GIT_CONFIG_GLOBAL` apunta a un archivo vacío real; la matriz de CI usa `fail-fast: false`. El límite de tiempo puesto en `bunfig.toml` no tenía efecto (Bun no lee esa clave): se sustituyó por `bun test --timeout 30000` en el script `test`, que usan la CI y la release. |
| INC-016 | 2026-12-15 | **Fallo real en Windows** (detectado por la CI de la v0.2.0, nunca publicado): `exec` lanzaba todos los comandos con `shell: true` en Windows; Node no escapa los argumentos en ese modo, así que `git commit -m "chore: estructura inicial …"` recibía el mensaje partido y el commit inicial fallaba siempre. | El shell se usa solo para `npm`/`pnpm`/`npx` (scripts `.cmd`, sin argumentos con espacios) mediante `needsShell()`, también en `cabinet upgrade`; git y bun se lanzan directamente. Test de regresión de `needsShell`, y el test de CI que comprueba el mensaje exacto del commit ya se ejecuta en Windows. |
| INC-017 | 2026-12-15 | CI de la v0.2.0 en rojo en macOS (3 tests de `cabinet config`): los tests fijaban el idioma con `LANG=es_ES.UTF-8`, pero los equipos macOS de GitHub definen `LC_ALL=en_US.UTF-8`, que tiene prioridad, y la CLI respondía (correctamente) en inglés. No era un fallo de cabinet. | El test fija también `LC_ALL` y `LC_MESSAGES`. Verificado ejecutando toda la suite con `LC_ALL=en_US.UTF-8`. |
| INC-018 | 2026-12-16 | `brew upgrade` a la 0.2.0 fallaba con `exec failed (EACCES)` al ejecutar `cabinet completion bash`: Homebrew descarga el binario sin permiso de ejecución y solo corrige permisos en la limpieza final, pero `generate_completions_from_executable` (nuevo en la 0.2.0) lo ejecuta antes, dentro del bloque `install`. En la 0.1.0 no se notaba porque no se ejecutaba durante la instalación. Lo reportó el usuario. | La fórmula hace `(bin/"cabinet").chmod 0755` antes de generar el autocompletado. Verificado con Homebrew real en un tap local temporal: la fórmula publicada reproduce el error y la corregida instala, genera el autocompletado (bash, zsh, fish) y pasa `brew test`. Se corrige la plantilla y la fórmula publicada del tap (`ed9408/homebrew-cabinet@f62f375`, sin nueva versión de cabinet). **Verificado por el usuario (2026-12-17):** `brew update && brew upgrade cabinet` instala la 0.2.0, el binario queda ejecutable, Homebrew instala el autocompletado de zsh, bash, fish y PowerShell, y Tab completa en zsh. |
| INC-019 | 2026-12-17 | Alias `@/` en NestJS: ni `nest build` ni `nest start` (Nest 12, compilador tsc) reescriben los alias de `tsconfig`; el `dist/` resultante falla en Node con `Cannot find module '@/…'`. Con `baseUrl` tampoco (además TS 6 la marca obsoleta) y `tsc-alias` solo arregla la compilación, no `nest start --watch`. | NestJS usa rutas relativas (convención de `nest g`), con el motivo en su ARCHITECTURE.md. Detectado por el smoke test: no se asumió que el alias funcionaba solo por estar en `tsconfig`. |
| INC-020 | 2026-12-17 | Al probar las reglas, el banco de pruebas dio 35 falsos "sin violaciones": lanzaba el ejecutable `depcruise`, cuyo `#!/usr/bin/env node` falla sin Node, y una salida vacía se interpretaba como "todo correcto". No afectaba a los proyectos generados (`bun run` aporta su `node`). | dependency-cruiser se lanza con `bun` explícito, y los tests fallan si no devuelve resultado o si no analizó ningún archivo. Con eso los 60 casos se verificaron de verdad. |
| INC-021 | 2026-12-17 | GitHub no asignó equipo `macos-latest` (ARM) en 3 de las 4 últimas ejecuciones de CI (el trabajo se cancela a los 15 min sin ejecutar ningún paso), lo que bloqueaba publicar con el criterio "macOS en verde". | Decisión del usuario: macOS se prueba en ARM (`macos-latest`) e Intel (`macos-15-intel`), con `continue-on-error`, y un trabajo final "macOS (ARM o Intel)" pasa si al menos uno pasó y ninguno falló de verdad (falla si alguno falla o si ninguno se ejecutó). Además, Intel prueba la arquitectura del ejecutable `darwin-x64`, que antes no se probaba. Lógica verificada con los datos reales de la API de GitHub. |
| INC-022 | 2026-12-17 | Primera CI con macOS en ARM e Intel: los dos se ejecutaron y fallaron en el paso "Hono sobre Node.js" porque el script de la CI usaba `sed -i '1i …'` (sintaxis de GNU sed); en macOS (BSD sed) falla. Error del script de CI, no de cabinet; el trabajo "macOS (ARM o Intel)" lo marcó en rojo correctamente. El resto (Node real con ejemplos, ESLint y `node --test`) pasó en macOS. | Se antepone la línea con `{ echo …; cat archivo; } > tmp && mv`, portable entre GNU y BSD. No queda ningún `sed -i` en los workflows. |
| INC-023 | 2026-12-18 | La v0.4.0 documentó que los `elements` de las plantillas de usuario admiten no tener `path` (recursos repartidos por capas) y archivos por framework (`frameworks`), pero el esquema de validación seguía exigiendo `path` y descartaba `readme`, `multiWord` y `frameworks`. Ninguna prueba lo cubría: los tests validaban solo elementos con `path`. Detectado al revisar el esquema para los frameworks personalizados. | El esquema acepta los nuevos campos; sin `path`, cada archivo debe llevar `{{name}}` o `{{Name}}`. Tests de ambos casos en `tests/user-templates.test.ts`. |
| INC-024 | 2026-12-28 | Solid 2 ya es `latest` en npm (`solid-js` 2.0.6), pero su compilador sigue en pruebas (`vite-plugin-solid` 3.0.0-next, `babel-preset-solid` 2.0.0-rc) y el `vite-plugin-solid` estable (2.11) solo admite `solid-js ^1.7.2`. | Los proyectos de SolidJS usan `solid-js ^1.9.0` (la etiqueta `v1-latest`). Pasar a Solid 2 queda como punto de mantenimiento en ROADMAP.md, como TypeScript 7 (INC-003). |
| INC-025 | 2026-12-28 | Tests en SolidJS: `vite-plugin-solid` fija por su cuenta el entorno `jsdom` de Vitest al detectarlo, sin que esté instalado ("Cannot find package 'jsdom'"). Instalando `jsdom` 31 tampoco funcionaba sobre Bun: usa `undici.interceptors.decompress`, que Bun no tiene, y aquí Vitest se ejecuta con Bun (INC-002), como le pasaría a cualquier usuario sin Node. Lint, build y reglas pasaban; solo lo detectó la verificación con proyectos reales. | Con `--tests`, los proyectos de Solid incluyen un `vitest.config.ts` que hereda de `vite.config.ts` y fija `happy-dom` (que funciona en Bun y en Node), y `happy-dom` en las dependencias de desarrollo. Test en `tests/extras.test.ts`. |
