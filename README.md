# cabinet

```text
 ██████╗ █████╗ ██████╗ ██╗███╗   ██╗███████╗████████╗
██╔════╝██╔══██╗██╔══██╗██║████╗  ██║██╔════╝╚══██╔══╝
██║     ███████║██████╔╝██║██╔██╗ ██║█████╗     ██║
██║     ██╔══██║██╔══██╗██║██║╚██╗██║██╔══╝     ██║
╚██████╗██║  ██║██████╔╝██║██║ ╚████║███████╗   ██║
 ╚═════╝╚═╝  ╚═╝╚═════╝ ╚═╝╚═╝  ╚═══╝╚══════╝   ╚═╝
```

Crea proyectos **frontend**, **backend** o **full stack** con la estructura de carpetas de una
arquitectura ya definida. Eliges el tipo de proyecto, el framework y una arquitectura compatible, y
cabinet genera:

- las carpetas de la arquitectura, con un `README.md` en cada capa que explica qué va ahí;
- los archivos base del framework (`package.json`, `tsconfig.json`, punto de entrada…), listos para instalar y ejecutar;
- un `ARCHITECTURE.md` que resume la arquitectura y sus capas;
- opcionalmente, el repositorio git y las dependencias instaladas.

Después, `cabinet add` añade al proyecto nuevas features, módulos o contextos con la estructura
correcta de su arquitectura.

## Contenido

- [Instalación](#instalación)
- [Primeros pasos](#primeros-pasos)
- [Comandos](#comandos)
- [Catálogo](#catálogo)
- [Bun o Node.js](#bun-o-nodejs)
- [Imports con `@/`](#imports-con-)
- [Código de ejemplo](#código-de-ejemplo)
- [Linter y tests](#linter-y-tests)
- [Reglas de dependencias](#reglas-de-dependencias)
- [Añadir elementos a un proyecto](#añadir-elementos-a-un-proyecto)
- [Reproducir un proyecto](#reproducir-un-proyecto)
- [Preferencias](#preferencias)
- [Plantillas personalizadas](#plantillas-personalizadas)
- [Autocompletado](#autocompletado)
- [Idioma](#idioma)
- [Solución de problemas](#solución-de-problemas)
- [Actualizar y desinstalar](#actualizar-y-desinstalar)

## Instalación

Elige una opción:

```bash
# macOS / Linux
curl -fsSL https://raw.githubusercontent.com/ed9408/cabinet/main/install/install.sh | sh

# Windows (PowerShell)
irm https://raw.githubusercontent.com/ed9408/cabinet/main/install/install.ps1 | iex

# Homebrew (macOS / Linux)
brew install ed9408/cabinet/cabinet

# npm (requiere Node.js ≥ 20 o Bun)
npm install -g cabinet-cli
```

Los ejecutables de los scripts de instalación y Homebrew son autónomos: no necesitas tener Node.js
ni Bun para ejecutar `cabinet`. Comprueba la instalación con:

```bash
cabinet --version
```

> En macOS/Linux el script instala en `~/.local/bin`. Si esa carpeta no está en tu `PATH`, el
> instalador te indica la línea que debes añadir a `~/.zshrc` o `~/.bashrc`.

## Primeros pasos

Ejecuta `cabinet` sin argumentos y responde las preguntas:

```bash
cabinet
```

El asistente te pide el nombre, el tipo de proyecto, el framework, la arquitectura, el gestor de
paquetes, y si quieres inicializar git (con un commit inicial) e instalar dependencias. Antes de escribir nada te muestra la
estructura que va a crear para que la confirmes.

También puedes hacerlo en una sola línea. Por ejemplo, una API con Hono y arquitectura hexagonal:

```bash
cabinet new mi-api --framework hono --arch hexagonal
```

Estructura generada (resumida):

```text
mi-api/
├── src/
│   ├── adapters/
│   │   ├── in/http/
│   │   └── out/{external,persistence}/
│   ├── application/
│   │   ├── ports/{in,out}/
│   │   └── services/
│   ├── config/
│   ├── domain/{model,services}/
│   └── index.ts
├── ARCHITECTURE.md
├── .dependency-cruiser.json
├── cabinet.json
├── README.md
├── package.json
└── tsconfig.json
```

Después:

```bash
cd mi-api
bun install
bun run dev
```

Lee `ARCHITECTURE.md` y los `README.md` de cada carpeta para saber qué va en cada capa.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `cabinet` | Abre el asistente interactivo. |
| `cabinet new [nombre] [opciones]` | Crea un proyecto. Pregunta lo que no indiques. |
| `cabinet add [elemento] [nombre]` | [Añade](#añadir-elementos-a-un-proyecto) una feature, módulo, contexto… al proyecto actual con la estructura de su arquitectura. |
| `cabinet list` | Muestra los frameworks y las arquitecturas compatibles con cada uno. |
| `cabinet list archs` | Muestra todas las arquitecturas y a qué aplican. |
| `cabinet config` | Edita tus [preferencias](#preferencias) (gestor, git, dependencias, idioma). |
| `cabinet doctor` | Diagnóstico del entorno: versión, método de instalación, runtimes, gestores de paquetes, git, preferencias y plantillas. |
| `cabinet completion <shell>` | Script de [autocompletado](#autocompletado) para bash, zsh, fish o PowerShell. |
| `cabinet upgrade [--check]` | [Actualiza cabinet](#actualizar-y-desinstalar) a la última versión, según cómo lo instalaste. |
| `cabinet templates …` | Gestiona [plantillas personalizadas](#plantillas-personalizadas). |
| `cabinet --help` / `--version` | Ayuda y versión. |

### Opciones de `cabinet new`

| Opción | Descripción |
| --- | --- |
| `-t, --type <tipo>` | `frontend`, `backend` o `fullstack`. Se deduce del framework si lo indicas. |
| `-f, --framework <id>` | Framework (ver `cabinet list`). |
| `-a, --arch <id>` | Arquitectura compatible con el framework. |
| `--web-framework <id>`, `--web-arch <id>` | Solo monorepo: framework y arquitectura de `apps/web`. |
| `--api-framework <id>`, `--api-arch <id>` | Solo monorepo: framework y arquitectura de `apps/api`. |
| `--pm <gestor>` | `bun`, `npm` o `pnpm`. Por defecto, el primero instalado en ese orden; el asistente solo ofrece los que tienes instalados. En Express, Fastify, Hono y NestJS también decide el runtime. |
| `--git` / `--no-git` | Inicializar o no un repositorio git. |
| `--commit` / `--no-commit` | Crear o no el commit inicial (requiere git). Se hace después de instalar dependencias, para incluir el lockfile. |
| `--install` / `--no-install` | Instalar o no las dependencias. |
| `--lint <linter>` | [Linter y formateador](#linter-y-tests): `biome`, `eslint` (ESLint + Prettier) o `none` (por defecto). |
| `--tests` / `--no-tests` | Añadir o no [tests](#linter-y-tests) con el runner de cada ecosistema (por defecto, no). |
| `--with-examples` / `--no-examples` | Incluir o no [código de ejemplo](#código-de-ejemplo) por capa (por defecto, no; el asistente lo pregunta). |
| `--rules` / `--no-rules` | Generar o no las [reglas de dependencias](#reglas-de-dependencias) entre capas (por defecto, sí). |
| `--from <archivo>` | Reutiliza las elecciones de un [`cabinet.json`](#reproducir-un-proyecto). Los flags tienen prioridad sobre el archivo. |
| `--dry-run` | Muestra la estructura sin escribir nada. |
| `-y, --yes` | No pregunta nada. Si falta una opción obligatoria, termina con error y te dice los valores válidos. |

### Ejemplos

```bash
# Ver qué se generaría, sin crear nada
cabinet new demo -f nextjs -a next-clean --dry-run

# Frontend con React y Feature-Sliced Design, con pnpm, git y dependencias instaladas
cabinet new web -f react -a fsd --pm pnpm --git --install

# Monorepo: frontend Vue + API NestJS
cabinet new shop -f monorepo -a monorepo-basic \
  --web-framework vue --web-arch feature-based \
  --api-framework nestjs --api-arch nest-modular

# Uso en scripts o CI (sin preguntas)
cabinet new svc -f express -a clean --pm npm -y

# Solo las arquitecturas de backend
cabinet list archs --type backend
```

## Catálogo

| Tipo | Framework (`--framework`) | Arquitecturas (`--arch`) |
| --- | --- | --- |
| Frontend | `react`, `vue`, `svelte`, `solid` · `vanilla` (sin framework), con Vite + TypeScript · `angular` (CLI de Angular) | `fsd` Feature-Sliced Design · `atomic` Atomic Design · `feature-based` · `clean-frontend` Clean Architecture |
| Backend | `bun`, `node` (sin framework) · `hono` · `express` · `fastify` · `elysia` (solo Bun) · `nestjs` | `layered` Capas/MVC · `clean` Clean Architecture · `hexagonal` · `ddd` Domain-Driven Design · `vertical-slice` · `nest-modular` (solo NestJS) |
| Full stack | `nextjs` | `next-feature-based` · `next-clean` |
| | `nuxt` | `nuxt-feature-based` · `nuxt-layers` |
| | `sveltekit` | `sveltekit-feature-based` · `sveltekit-clean` |
| | `astro` | `astro-feature-based` · `astro-clean` |
| | `react-router` | `react-router-feature-based` · `react-router-clean` |
| | `monorepo` | `monorepo-basic` · `monorepo-packages`, más una arquitectura frontend para `apps/web` y una backend para `apps/api` |

`cabinet list` muestra siempre el catálogo actualizado, incluidas tus plantillas.

### Backend sin framework

- **`bun`**: servidor HTTP con `Bun.serve`.
- **`node`**: servidor con `node:http` (o `node:https`) que ejecuta TypeScript con el soporte nativo de
  Node.js ≥ 22.18. En los imports relativos usa la extensión `.ts`; al compilar se convierten a `.js`.

Ninguno añade dependencias. El asistente solo los ofrece si tienes instalado el runtime
correspondiente, y `cabinet list` marca los que no encuentra. Si lo pides con `-f`, el proyecto se
genera igualmente y se muestra un aviso.

### Frontend sin framework

- **`vanilla`**: Vite + TypeScript sin framework de UI; el código trabaja directamente con el DOM.
  Admite las cuatro arquitecturas de frontend, el alias `@/`, el código de ejemplo, Biome o ESLint,
  Vitest y `cabinet add` (en Atomic Design, cada componente es una función que devuelve un `HTMLElement`).

## Bun o Node.js

Express, Fastify, Hono y NestJS funcionan en ambos runtimes. El gestor de paquetes que elijas decide cuál se usa:

| Framework | `--pm` | Runtime | `dev` / `start` |
| --- | --- | --- | --- |
| Express, Fastify, Hono | `bun` | Bun | `bun --watch src/index.ts` / `bun dist/index.js` |
| Express, Fastify, Hono | `npm`, `pnpm` | Node.js | `tsx watch src/index.ts` / `node dist/index.js` |
| NestJS | `bun` | Bun | `nest start --watch --exec bun` / `bun dist/main.js` |
| NestJS | `npm`, `pnpm` | Node.js | `nest start --watch` / `node dist/main` |

Con `--pm bun` el proyecto no necesita Node.js, ni en desarrollo ni en producción.

**Elysia** solo funciona sobre Bun: sus scripts usan siempre Bun (`bun --watch src/index.ts` /
`bun dist/index.js`), aunque instales las dependencias con npm o pnpm. Como `bun`, el asistente solo
lo ofrece si tienes Bun instalado.

**NestJS en Bun:** los scripts generados compilan con `tsc` y Bun ejecuta el resultado. Si ejecutas el
TypeScript directamente con Bun (`bun src/main.ts`), las dependencias circulares con `forwardRef`
fallan con `Cannot access 'X' before initialization`. En ese caso, tipa esos parámetros con
`WrapperType<T>`, que se genera en `src/common/types/`:

```ts
constructor(@Inject(forwardRef(() => BService)) private readonly b: WrapperType<BService>) {}
```

## Imports con `@/`

Los proyectos generados traen configurado el alias `@/`, que apunta a la carpeta de código (`src/`,
o `app/` en Nuxt). Así importas entre capas sin rutas relativas largas:

```ts
import { User } from "@/domain/entities/user"; // en lugar de "../../../domain/entities/user"
```

Cada `ARCHITECTURE.md` incluye un ejemplo con una capa real de su arquitectura.

| Proyecto | Alias |
| --- | --- |
| React, Vue, Svelte, Solid, sin framework (Vite), Angular, Next.js, Nuxt, Astro | `@/` (en Angular, hacia `src/app`) (configurado en `tsconfig` y en Vite; Next y Nuxt lo traen de serie) |
| Bun, Elysia, y Hono / Express / Fastify con `--pm bun` | `@/` (Bun lo resuelve al ejecutar y al empaquetar) |
| Hono / Express / Fastify con `--pm npm` o `pnpm` (Node.js) | `@/`, **con extensión `.js`** (`@/domain/user.js`), como exige Node en módulos ES. Al compilar, `tsc-alias` lo convierte en una ruta relativa |
| React Router | `~/` hacia `app/` (la convención de su plantilla oficial) |
| SvelteKit | `#lib/` hacia `src/lib`, **con extensión `.js`** (`#lib/domain/user.js`). SvelteKit 3 sustituyó `$lib` por este import de subruta de `package.json`, que TypeScript solo resuelve con la extensión |
| NestJS, Node.js sin framework | Rutas relativas. Las herramientas de Nest no reescriben los alias, y Node no los entiende sin herramientas extra |

## Código de ejemplo

Con `--with-examples` (o respondiendo Sí en el asistente), el proyecto incluye un caso completo de
**usuarios** resuelto según su arquitectura, para ver cómo se comunican las capas:

| Tipo | Qué incluye |
| --- | --- |
| Backend | Dominio con validación, caso de uso, repositorio en memoria y API HTTP conectada al framework: `POST /users` y `GET /users/:id` |
| Frontend | Entidad, cliente HTTP, caso de uso y un store que puedes usar desde React, Vue o Svelte (los componentes se explican en `ARCHITECTURE.md`) |
| Next.js, Nuxt | Lógica de servidor y API en `/api/users` (route handlers o endpoints de Nitro) |

Cada arquitectura lo resuelve a su manera. Por ejemplo, en hexagonal con puertos y adaptadores, en
DDD con un agregado, un value object y un evento de dominio, y en vertical slice con un slice por caso
de uso. El ejemplo cumple las [reglas de dependencias](#reglas-de-dependencias) del proyecto, y su
`ARCHITECTURE.md` explica el recorrido e incluye comandos `curl` para probarlo:

```bash
cabinet new api -f hono -a hexagonal --with-examples
cd api && bun install && bun run dev
curl -X POST http://localhost:3000/users -H "content-type: application/json" -d '{"name":"Ada","email":"ada@example.com"}'
```

Los datos se guardan en memoria. Sustituye el repositorio por tu base de datos y borra lo que no necesites.

## Linter y tests

El asistente pregunta si quieres un linter y tests (no viene nada marcado por defecto), o puedes
indicarlo con `--lint` y `--tests`:

| Linter (`--lint`) | Qué configura |
| --- | --- |
| `biome` | [Biome](https://biomejs.dev): lint y formato en una sola herramienta |
| `eslint` | ESLint + Prettier, con la configuración propia de cada framework (React Hooks, Vue, Svelte, Next, Nuxt) |

Se añaden los scripts `lint` (comprueba el código y el formato) y `format` (aplica el formato). Si
eliges instalar dependencias, cabinet aplica el formato al terminar, así el proyecto cumple el linter
desde el principio.

Los tests (`--tests`) usan el runner propio de cada ecosistema y van en la carpeta `tests/`:

| Proyecto | Runner |
| --- | --- |
| Bun, Elysia, y Hono/Express/Fastify con `--pm bun` | `bun test` |
| Node.js sin framework | `node --test` (sin dependencias) |
| React, Vue, Svelte, Solid, sin framework (Vite), Angular, Next.js, Nuxt, SvelteKit, Astro, React Router, y Hono/Express/Fastify con npm/pnpm | Vitest (en Angular, sin `ng test`: Vitest directamente) |
| NestJS | Jest |

Con el [código de ejemplo](#código-de-ejemplo), el test prueba el caso real: crea y recupera un
usuario y rechaza un email inválido, o prueba el store en frontend. Sin él, es un test inicial para
sustituir por los tuyos.

## Reglas de dependencias

Cada proyecto incluye reglas que hacen que la arquitectura **se cumpla**, no solo que se describa: por
ejemplo, que `domain` no importe de `infrastructure`, que una feature no importe otra, o que en FSD
cada capa solo use las inferiores. Se comprueban con [dependency-cruiser](https://github.com/sverweij/dependency-cruiser):

```bash
bun run check:architecture        # o npm / pnpm run check:architecture
```

```text
  error domain-independiente: src/domain/user.ts → src/infrastructure/db.ts

x 1 dependency violations (1 errors, 0 warnings).
```

Termina con error si alguna se incumple, así que puedes añadirlo a tu CI. Las reglas de cada
arquitectura aparecen en su `ARCHITECTURE.md`, y puedes ajustarlas en `.dependency-cruiser.json`.
También se avisa de las dependencias circulares.

- Funcionan con `.ts`, `.vue` y `.svelte`, y entienden el alias `@/`.
- En un monorepo, la raíz comprueba las reglas entre apps y paquetes, y después las de cada app.
- Para no generarlas: `--no-rules`, o `cabinet config set rules false`.

## Añadir elementos a un proyecto

Dentro de un proyecto generado con cabinet, `cabinet add` crea un elemento nuevo con la estructura
de su arquitectura. Lee la arquitectura del `cabinet.json` del proyecto, que busca en la carpeta
actual y en las superiores.

- En las arquitecturas por slices (FSD, feature-based, DDD…), crea las carpetas del slice, con un
  `README.md` en cada una, y su API pública (`index.ts`).
- En las arquitecturas por capas (Capas/MVC, Clean, Hexagonal), `resource` crea un archivo por capa
  con un esqueleto tipado, sin lógica de negocio: entidad, contrato del repositorio, caso de uso o
  servicio, repositorio en memoria y controlador, ya conectados entre sí respetando las capas. Las
  rutas HTTP y la composición (`config/` o `di/`) se conectan a mano; el comentario de cada archivo
  explica cómo.
- En Atomic Design, crea un componente en el formato del framework (`.tsx` en React y Solid, `.vue`,
  `.svelte`, un componente standalone en Angular, o una función en `.ts` sin framework) con su `index.ts`.

```bash
cabinet add feature payments          # FSD: src/features/payments/{ui,model,api} + index.ts
cabinet add module billing            # NestJS: módulo, controlador y servicio, registrado en AppModule
cabinet add slice orders/create-order # Vertical slice: src/features/orders/create-order
cabinet add resource payment          # Clean: entidad, repositorio, caso de uso, controlador…
cabinet add atom button               # Atomic (React): src/components/atoms/Button/Button.tsx
cabinet add                           # asistente: elige qué añadir y el nombre
cabinet add feature payments --dry-run
```

| Arquitectura | Elementos |
| --- | --- |
| Feature-Sliced Design | `page`, `widget`, `feature`, `entity` |
| Feature-based (frontend, Next.js, Nuxt) | `feature` |
| Domain-Driven Design | `context` (con sus capas de dominio, aplicación, infraestructura y presentación) |
| Vertical Slice | `slice` (nombre `<área>/<slice>`) |
| Monolito modular (NestJS) | `module` |
| Capas/MVC, Clean, Hexagonal, Clean (frontend), Clean (Next.js) | `resource` |
| Atomic Design | `atom`, `molecule`, `organism`, `template` (en Vue, con nombre de dos palabras: `base-button`) |
| Nuxt Layers | `layer` (con su `nuxt.config.ts`) |
| Monorepo | `package` (en `packages/`, con su `package.json`) |

- El nombre va en kebab-case (`user-profile`); las clases, interfaces y componentes se nombran a partir de él (`UserProfile`, `UserProfileModule`). No puede coincidir con un global de JavaScript (`map`, `date`…).
- Si el elemento ya existe, no se modifica nada.
- En un monorepo, cabinet añade el elemento en la app que lo tenga; si lo tienen las dos, usa la de la carpeta actual o la que indiques con `--app web|api`.
- Lo añadido cumple las [reglas de dependencias](#reglas-de-dependencias), que también se aplican a él: `check:architecture` detectará, por ejemplo, que una feature nueva importe otra.
- El `ARCHITECTURE.md` de cada proyecto lista los elementos disponibles. Las [plantillas personalizadas](#plantillas-personalizadas) pueden definir los suyos.

## Reproducir un proyecto

Cada proyecto generado incluye un `cabinet.json` con las elecciones que definen su estructura:

```json
{
  "cabinet": "0.5.0",
  "name": "api",
  "framework": "hono",
  "arch": "hexagonal",
  "pm": "bun"
}
```

Sirve para crear otros proyectos iguales (por ejemplo, el estándar de tu equipo, o en CI):

```bash
cabinet new otra-api --from api/cabinet.json              # mismas elecciones, otro nombre
cabinet new otra-api --from api/cabinet.json --pm pnpm    # los flags tienen prioridad
```

- `git`, `install` y `commit` no se guardan: dependen de tus [preferencias](#preferencias) o de los flags.
- Si el proyecto usa una [plantilla personalizada](#plantillas-personalizadas), tienes que tenerla instalada.
- Si lo generó una versión más nueva de cabinet, se avisa: puede contener opciones que tu versión no conoce.

## Preferencias

Si siempre respondes lo mismo (por ejemplo, `pnpm` y git sí), guárdalo como preferencia. El
asistente sigue preguntando, pero con tu preferencia ya seleccionada; con `-y` se usa directamente.
Los flags (`--pm`, `--git`, `--no-install`…) siempre tienen prioridad.

```bash
cabinet config                    # editor interactivo
cabinet config set pm pnpm        # guardar
cabinet config get pm             # consultar (solo imprime el valor)
cabinet config unset pm           # volver al valor por defecto
cabinet config list               # ver todas
```

| Preferencia | Valores | Sin definir |
| --- | --- | --- |
| `pm` | `bun`, `npm`, `pnpm` | El primero instalado (bun → npm → pnpm). Si el preferido no está instalado, se avisa y se usa este. |
| `git` | `true`, `false` | Se pregunta; con `-y`, no. |
| `install` | `true`, `false` | Se pregunta; con `-y`, no. |
| `commit` | `true`, `false` | Se pregunta (solo si se inicializa git); con `-y`, no. |
| `lang` | `es`, `en` | Idioma del sistema. |
| `updates` | `true`, `false` | Avisar de nuevas versiones (como mucho una consulta al día). |
| `rules` | `true`, `false` | Generar las reglas de dependencias entre capas (sí). |
| `examples` | `true`, `false` | Incluir código de ejemplo por capa (se pregunta, con No preseleccionado; con `-y`, no). |
| `lint` | `none`, `biome`, `eslint` | Linter y formateador (se pregunta, con Ninguno preseleccionado). |
| `tests` | `true`, `false` | Añadir tests (se pregunta, con No preseleccionado). |

Se guardan en `~/.cabinet/config.json`. Si el archivo tiene errores, los valores inválidos se ignoran
con un aviso.

## Plantillas personalizadas

Puedes añadir tus propias arquitecturas, por ejemplo el estándar de tu equipo. Son archivos JSON en
`~/.cabinet/templates/` (o en la carpeta que indiques con `CABINET_TEMPLATES_DIR`).

```bash
cabinet templates init mi-arquitectura          # crea un JSON de ejemplo
cabinet templates validate ~/.cabinet/templates/mi-arquitectura.json
cabinet templates                               # lista las plantillas cargadas
cabinet templates path                          # muestra la carpeta de plantillas
```

```json
{
  "id": "mi-arquitectura",
  "name": "Mi arquitectura",
  "description": { "es": "Cuándo usarla.", "en": "When to use it." },
  "appliesTo": ["backend"],
  "frameworks": ["hono", "express"],
  "tree": [
    { "path": "core", "description": "Lógica de negocio." },
    { "path": "~/scripts", "description": "Scripts del proyecto." }
  ],
  "files": [{ "path": "core/index.ts", "content": "// {{projectName}}\nexport {};\n" }]
}
```

| Campo | Obligatorio | Descripción |
| --- | --- | --- |
| `id` | Sí | Identificador para `--arch` (minúsculas, números y `-`). |
| `name`, `description` | Sí | Texto, o `{ "es": "…", "en": "…" }` para seguir el idioma de la CLI. |
| `appliesTo` | Sí | Tipos de proyecto: `frontend`, `backend`, `fullstack`. |
| `frameworks` | No | Limita la plantilla a estos frameworks. Sin él, aplica a todos los de `appliesTo`. |
| `tree` | Sí | Carpetas (capas) con su descripción; cada una recibe un `README.md`. |
| `files` | No | Archivos extra. En `content` puedes usar `{{projectName}}` y `{{packageName}}`. |
| `elements` | No | Elementos para [`cabinet add`](#añadir-elementos-a-un-proyecto): `{ "id", "description", "path", "dirs"?, "files"?, "segments"? }`. `path` debe incluir `{{name}}` (p. ej. `"modules/{{name}}"`); `dirs` son subcarpetas con su descripción y `files`, archivos con contenido. En rutas y contenidos puedes usar `{{name}}`, `{{Name}}`, `{{nameCamel}}` y `{{projectName}}`. `segments: 2` pide nombres `<área>/<nombre>`. Sin `path`, los archivos se reparten por las capas (como `resource`); con `"frameworks": [...]` en un archivo, solo se genera en esos frameworks. |
| `rules` | No | [Reglas de dependencias](#reglas-de-dependencias): `{ "name", "description", "from", "to", "toNot"? }`. `from`/`to` son expresiones regulares relativas a la carpeta de código (`~/` = raíz); en `to`, `$1`… son los grupos de `from`. |

- Las rutas son relativas a la carpeta de código del framework (`src`, o `app` en Nuxt). Si empiezan por `~/`, son relativas a la raíz del proyecto. No se permiten rutas absolutas ni `..`.
- Si una plantilla tiene el mismo `id` que una arquitectura interna, la sustituye (se muestra un aviso).
- Las plantillas con errores se ignoran con un aviso; el resto de la herramienta sigue funcionando.

### Frameworks personalizados

Una plantilla también puede ser un **framework**: los archivos base de los proyectos de tu equipo
(su `package.json`, `tsconfig.json`, configuración…). Se marca con `"kind": "framework"`:

```bash
cabinet templates init mi-backend --kind framework   # crea un ejemplo (backend con tsx)
cabinet new api -f mi-backend -a hexagonal
```

```json
{
  "kind": "framework",
  "id": "mi-backend",
  "name": "Backend del equipo",
  "description": "Archivos base de nuestros servicios.",
  "type": "backend",
  "srcDir": "src",
  "pathAlias": "@/",
  "files": [
    { "path": "package.json", "content": "{\n  \"name\": \"{{packageName}}\",\n  \"type\": \"module\"\n}\n" },
    { "path": "src/main.ts", "content": "console.log(\"{{projectName}}\");\n" }
  ]
}
```

| Campo | Obligatorio | Descripción |
| --- | --- | --- |
| `kind` | Sí | `"framework"`. |
| `id`, `name`, `description` | Sí | Como en las arquitecturas. |
| `type` | Sí | `frontend`, `backend` o `fullstack`: le aplican las arquitecturas de ese tipo, internas o tuyas. |
| `srcDir` | No | Carpeta donde se monta la arquitectura (`src` por defecto; `.` para la raíz). |
| `pathAlias` | No | Alias de imports hacia `srcDir` que tu configuración ya resuelve (p. ej. `"@/"`). Sin él, el código de ejemplo usa rutas relativas. |
| `files` | Sí | Archivos base, relativos a la raíz del proyecto. Debe incluir un `package.json` válido. En `content` puedes usar `{{projectName}}`, `{{packageName}}` y `{{pm}}`. Si no incluyes `README.md`, se genera uno. |

- Funcionan las reglas de dependencias, el linter, los tests (Vitest), `cabinet add` y los monorepos (como `apps/web` o `apps/api`). El código de ejemplo de backend se genera, pero sin conectarlo a un servidor: cabinet no sabe cómo monta las rutas tu framework.
- Una arquitectura puede limitarse a tu framework con `"frameworks": ["mi-backend"]`.
- El `cabinet.json` del proyecto lo registra en `customTemplates`, igual que las arquitecturas personalizadas.

### Plantillas compartidas desde un repositorio git

Para que todo un equipo use las mismas arquitecturas, guárdalas en un repositorio git e instálalo:

```bash
cabinet templates add https://github.com/mi-equipo/arquitecturas.git
cabinet templates add git@github.com:mi-equipo/arquitecturas.git --ref v2   # rama o tag
cabinet templates update                 # trae los cambios de todos los repositorios (o: update <nombre>)
cabinet templates remove arquitecturas   # elimina el repositorio y sus plantillas
cabinet templates list                   # plantillas y repositorios instalados
```

- El repositorio se clona en `~/.cabinet/templates/<nombre>/`; el nombre sale de la URL (cámbialo con `--name`).
- Se leen los JSON de su raíz y de su carpeta `templates/`, con el mismo formato que las plantillas locales. Se ignoran `package.json`, `tsconfig*.json` y similares.
- Solo se instala si contiene al menos una plantilla válida; las inválidas se avisan.
- Las plantillas son solo datos: cabinet no ejecuta nada del repositorio.
- Usa tus credenciales de git habituales (SSH o el gestor de credenciales). Si un repositorio privado necesita usuario y contraseña, git falla en lugar de pedirlos.
- Si dos plantillas usan el mismo `id`, se usa la última cargada y se avisa.

## Autocompletado

Con el autocompletado, Tab sugiere comandos, opciones y valores: frameworks, gestores, claves de
preferencias… Las arquitecturas que sugiere son solo las compatibles con el framework que ya
escribiste (`cabinet new api -f hono -a ⇥`), e incluyen tus plantillas personalizadas. En
`cabinet add ⇥`, sugiere los elementos de la arquitectura del proyecto en el que estás.

**Homebrew** lo instala automáticamente. Si tu zsh no lo carga, sigue la
[guía de Homebrew](https://docs.brew.sh/Shell-Completion) para añadir sus completados al shell.

Con las demás instalaciones, añádelo a tu shell una vez:

| Shell | Comando |
| --- | --- |
| zsh | `echo 'source <(cabinet completion zsh)' >> ~/.zshrc` (después de `compinit`; Oh My Zsh ya lo ejecuta) |
| bash | `echo 'eval "$(cabinet completion bash)"' >> ~/.bashrc` (en macOS, `~/.bash_profile`) |
| fish | `cabinet completion fish > ~/.config/fish/completions/cabinet.fish` |
| PowerShell | `Add-Content $PROFILE 'cabinet completion powershell \| Out-String \| Invoke-Expression'` |

Abre una terminal nueva para que tenga efecto.

## Idioma

cabinet se muestra en **español** si tu sistema usa cualquier variante de español (`es_ES`, `es_CO`,
`es-419`…) y en **inglés** en cualquier otro caso. La documentación que se genera en el proyecto
(`README.md`, `ARCHITECTURE.md`) sigue el mismo idioma.

Para elegir el idioma:

```bash
cabinet config set lang en   # de forma permanente
CABINET_LANG=es cabinet      # solo para un comando (tiene prioridad sobre la preferencia)
```

## Solución de problemas

Empieza por `cabinet doctor`: revisa tu entorno y te avisa de lo que falta o está mal configurado.
Si reportas un problema, incluye su salida (no muestra tu correo de git).

| Problema | Solución |
| --- | --- |
| `cabinet: command not found` tras instalar | Añade la carpeta de instalación al `PATH` (el instalador muestra la línea) y abre una terminal nueva. En Windows, cierra y vuelve a abrir la terminal. |
| `El directorio "…" ya existe y no está vacío` | Usa otro nombre o elimina la carpeta. cabinet nunca sobrescribe archivos. |
| No aparece `bun` o `node` en el asistente | No se encontró ese runtime en el `PATH`. Instálalo, o pídelo con `-f bun` / `-f node`. |
| No aparece `npm` o `pnpm` al elegir el gestor de paquetes | No está instalado o no está en el `PATH`. Puedes pedirlo con `--pm`, pero no se podrán instalar dependencias hasta que lo instales. |
| `Falta --framework` u otra opción | Estás usando `-y` o una terminal no interactiva: indica la opción o quita `-y`. |
| `No se creó el commit inicial` | git no tiene tu nombre y correo configurados (o el commit falló por otro motivo, que se indica). El proyecto sí se creó; configura git con `git config --global user.name` / `user.email` y haz el commit a mano. |
| `check:architecture` falla con `missing-tsc-transpiler` | dependency-cruiser necesita TypeScript 5–6, o 7.1 o posterior; **la 7.0 no es compatible**. Los proyectos generados usan `typescript@^6`. Ojo: hoy `^7` instala la 7.0. Si quieres TypeScript 7, espera a la 7.1 estable y usa `^7.1.0`. |
| `Plantilla omitida …` | Tu JSON tiene errores; compruébalo con `cabinet templates validate <archivo>`. |
| `No hay permiso para escribir en …` al ejecutar `cabinet upgrade` | Lo instalaste en una carpeta del sistema (p. ej. `/usr/local/bin`). Ejecuta `sudo cabinet upgrade`. |
| La CLI sale en otro idioma | Usa `cabinet config set lang es` (o `en`). Comprueba también que no tengas definida `CABINET_LANG`, que tiene prioridad. |

## Actualizar y desinstalar

Cuando hay una versión nueva, cabinet te avisa al terminar un comando (lo comprueba como mucho una vez
al día y nunca en scripts ni en CI). Para actualizar, sea cual sea la forma en que lo instalaste:

```bash
cabinet upgrade           # actualiza (pide confirmación; -y para no preguntar)
cabinet upgrade --check   # solo comprueba si hay versión nueva
```

`cabinet upgrade` detecta cómo se instaló y hace lo que corresponde: `brew upgrade` con Homebrew,
`npm`/`pnpm`/`bun add -g` si es un paquete global, o descarga el nuevo ejecutable, verifica su
checksum y reemplaza el actual si usaste el script de instalación. Para desactivar el aviso:
`cabinet config set updates false` (o la variable `CABINET_NO_UPDATE_CHECK=1`).

| Instalado con | Desinstalar |
| --- | --- |
| Script (macOS/Linux) | `rm ~/.local/bin/cabinet` |
| Script (Windows) | Borra `%LOCALAPPDATA%\cabinet` y quítalo del `PATH` |
| Homebrew | `brew uninstall cabinet` |
| npm | `npm uninstall -g cabinet-cli` |

Tus preferencias y plantillas personalizadas están en `~/.cabinet/`; bórrala si ya no las necesitas.

---

[Cambios](CHANGELOG.md) · [Roadmap](ROADMAP.md) · [Contribuir y desarrollo](CONTRIBUTING.md) · [Licencia MIT](LICENSE)
