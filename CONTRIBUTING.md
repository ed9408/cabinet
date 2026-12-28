# Contribuir y desarrollo

Guía para quien mantiene o amplía cabinet. Para usar la herramienta, consulta el [README](README.md).

- [Entorno de desarrollo](#entorno-de-desarrollo)
- [Estructura del código](#estructura-del-código)
- [Cómo extender el catálogo](#cómo-extender-el-catálogo)
- [Decisiones de diseño](#decisiones-de-diseño)
- [Pruebas](#pruebas)
- [Publicar una versión](#publicar-una-versión)
- [Seguimiento del trabajo](#seguimiento-del-trabajo)

## Entorno de desarrollo

Requisitos: [Bun](https://bun.com) ≥ 1.4. Node.js es opcional (la CI prueba el paquete npm con Node).

```bash
bun install
bun run dev                  # asistente desde el código fuente
bun run dev -- list          # cualquier comando: bun run dev -- <args>
bun test                     # tests
bun check                    # tipos
bun run build                # ejecutables en dist/bin (macOS, Linux y Windows; x64/arm64) + checksums
bun run build -- --current   # solo la plataforma actual
bun run build:npm            # bundle para npm en dist/npm/cli.js
```

Para probar en otro idioma: `CABINET_LANG=en bun run dev`.

Variables útiles al desarrollar:

| Variable | Para qué |
| --- | --- |
| `CABINET_HOME` | Carpeta de datos (preferencias, plantillas, caché del aviso de versión). Por defecto `~/.cabinet` |
| `CABINET_LANG` | Forzar idioma (`es`/`en`) |
| `CABINET_RELEASES_URL` | Base de las releases (por defecto `https://github.com/ed9408/cabinet/releases`); los tests de `upgrade` la apuntan a un servidor local |
| `CABINET_NO_UPDATE_CHECK` | Desactivar el aviso de nueva versión |

Para no tocar tus preferencias ni plantillas reales al probar, usa otra carpeta de datos:
`CABINET_HOME=/tmp/cabinet-pruebas bun run dev -- config`. Los tests de `tests/config.test.ts` hacen
lo mismo.

## Estructura del código

```text
src/
  cli.ts                  entrada: parseo de argumentos y despacho de comandos
  commands/               new (asistente + modo no interactivo), list, templates, config, doctor
  tui/prompts.ts          preguntas interactivas (@clack/prompts)
  completions/            scripts de autocompletado (bash, zsh, fish, PowerShell), importados como texto
  i18n/                   detección de idioma y mensajes (es.ts, en.ts)
  core/
    types.ts              modelo: Framework, Architecture, Plan…
    registry.ts           catálogo + reglas de compatibilidad
    generator.ts          buildPlan (plan en memoria) y writePlan (escritura)
    user-templates.ts     carga y validación de ~/.cabinet/templates
    config.ts             preferencias (~/.cabinet/config.json)
    install.ts            método de instalación (Homebrew, script, npm, código fuente)
    complete.ts           sugerencias de autocompletado (`cabinet __complete`)
    project-file.ts       cabinet.json del proyecto generado y `cabinet new --from`
    extras.ts             linter/formateador (Biome, ESLint + Prettier) y tests (--lint, --tests)
    update.ts             última versión publicada, aviso diario y reemplazo del ejecutable (`cabinet upgrade`)
    runtime.ts            detección (y versión) de runtimes y gestores de paquetes instalados
    tree.ts, render.ts, exec.ts
  catalog/
    frameworks/           archivos base de cada framework (frontend, backend, fullstack)
    architectures/        árboles de carpetas de cada arquitectura
    rules.ts              reglas de dependencias de cada arquitectura (dependency-cruiser)
    examples.ts           código de ejemplo de cada arquitectura (--with-examples)
tests/                    bun test
scripts/                  build multiplataforma y generación de la fórmula de Homebrew
install/                  install.sh / install.ps1
packaging/homebrew/       plantilla de la fórmula
.github/workflows/        ci.yml (tests en macOS/Linux/Windows) y release.yml
```

Flujo de `cabinet new`: `commands/new.ts` resuelve las opciones (flags o preguntas) →
`buildPlan` valida compatibilidades y construye en memoria la lista de carpetas y archivos →
se muestra el árbol → `writePlan` escribe → opcionalmente `git init` e instalación.

## Cómo extender el catálogo

**Nueva arquitectura:** crea un objeto `Architecture` en `src/catalog/architectures/<tipo>.ts` y
añádelo a la lista exportada del archivo.

- `appliesTo`: tipos de proyecto; `frameworks` (opcional) la limita a frameworks concretos.
- Cada nodo de `tree` genera una carpeta con su `README.md`. Rutas relativas a `framework.srcDir`; con `~/`, relativas a la raíz.
- `name` puede ser una cadena si es un nombre propio; **las descripciones deben tener `es` y `en`** (un test lo comprueba).

**Nuevo framework:** crea un objeto `Framework` en `src/catalog/frameworks/<tipo>.ts`.

- `files(ctx)` devuelve los archivos base; usa `ctx.pm` si el runtime depende del gestor (ver `serverProject` en `backend.ts`).
- Si es un proyecto sin framework atado a un runtime, define `runtime: "bun" | "node"` para que el asistente lo filtre.
- Alias de imports: si el proyecto resuelve `@/` → `srcDir` (en `tsconfig` **y** en quien ejecuta o empaqueta),
  define `pathAlias: "@/"`; si los imports necesitan extensión (Node con `NodeNext`), `aliasExtension`. Si no
  se puede configurar de forma fiable, omite `pathAlias` y explica el motivo en `noAliasReason`. Comprueba
  siempre que el alias funciona compilando y ejecutando un proyecto real (no basta con `tsconfig`).
- Los textos visibles en los archivos generados salen de `t` (i18n), no se escriben fijos.

**Nuevo mensaje de la CLI:** añádelo a `src/i18n/es.ts` y `src/i18n/en.ts`. El tipo de `en` es
`typeof es`, así que TypeScript falla si falta alguna clave.

Los tests recorren automáticamente todas las combinaciones nuevas del catálogo. Aun así, haz un
smoke test real (ver [Pruebas](#pruebas)), porque los tests no instalan dependencias ni compilan.

## Decisiones de diseño

- **Solo APIs de Node en el código** (`node:fs`, `node:path`, `node:child_process`…), nada de `Bun.*`:
  el mismo código sirve para el ejecutable compilado con Bun y para el bundle npm que corre en Node.
- **Dependencias en `devDependencies`**: se empaquetan dentro del bundle, así que el paquete npm no
  instala nada adicional.
- **TypeScript `^6` en los proyectos generados**: vue-tsc, svelte-check, Next y Nest CLI aún no
  funcionan con TypeScript 7 (INC-003).
- **El gestor de paquetes decide el runtime** de Express, Hono y NestJS: `bun` → Bun; `npm`/`pnpm` →
  Node.js, porque ambos requieren Node.
- **NestJS en Bun compila con `tsc`**: si Bun transpila el código directamente, las dependencias
  circulares con `forwardRef` fallan (INC-009).
- **Detección de runtimes**: `bun run` añade al `PATH` un `node` falso que en realidad es Bun; se
  descarta comprobando `process.versions.bun` (INC-006).
- **Idioma**: cualquier locale `es*` → español, el resto → inglés; `CABINET_LANG` lo fuerza.

## Código de ejemplo

Los ejemplos de cada arquitectura están en `src/catalog/examples.ts` (siempre el caso "usuarios"), y
los adaptadores HTTP de cada backend, en `exampleAdapter` de `src/catalog/frameworks/backend.ts`.

- Escribe los imports entre capas como `"@/ruta"` (relativa a la carpeta de código, sin extensión):
  `rewriteImports()` los adapta al framework (alias, `.js` en Node o rutas relativas).
- Usa `import type` para los tipos y solo sintaxis "borrable": Node sin framework ejecuta TypeScript
  sin compilar, así que nada de `enum` ni parámetros-propiedad (salvo en `nest-modular`).
- En backend, la fachada exporta `getUser(id)` y `createUser(input)`; así un solo adaptador por
  framework sirve para todas las arquitecturas.
- El ejemplo debe cumplir las reglas de su arquitectura.

Los tests (`tests/examples.test.ts`) comprueban que cada import apunta a un archivo existente y que
la sintaxis es válida. La verificación completa genera 78 proyectos: instala, compila, comprueba las
reglas y prueba la API.

```bash
bun run scripts/verify-examples.ts                         # todo (varios minutos)
ONLY=bun,express-npm bun run scripts/verify-examples.ts    # solo esas variantes de backend
```

Ejecútala antes de publicar si cambias un framework, un ejemplo o un adaptador.

## Linter y tests

Las configuraciones de los extras están en `src/core/extras.ts`: Biome, ESLint + Prettier por framework
(`eslintConfig()`) y el runner de tests de cada ecosistema (`testRunner()`). Las APIs de ESLint y de
sus plugins cambian a menudo, así que verifícalas con proyectos reales:

```bash
bun run scripts/verify-extras.ts              # 56 proyectos: format, lint, test, build y reglas
ONLY=vue,next bun run scripts/verify-extras.ts
```

Los tests de Node sin framework (`node --test`) necesitan Node real; sin él se omiten y los ejecuta la CI.

## Elementos de `cabinet add`

Los elementos de cada arquitectura (feature, contexto, módulo…) están en `src/catalog/elements.ts`, y
la lógica del comando en `src/core/add.ts`. Lo que generan debe cumplir las reglas de su arquitectura
y venir ya formateado como lo dejan Biome y Prettier (ancho 100), para que `lint` pase sin `format`.
En NestJS, `registerNestModule()` añade el módulo a `AppModule` editando el texto; si no reconoce el
archivo, crea el módulo igualmente y explica cómo registrarlo a mano.

Los imports entre archivos se escriben como `@/ruta` y se adaptan al framework; al convertirse en
rutas relativas (Node sin framework, NestJS) se reordenan como lo haría Biome (`sortImports()`). Los
recursos de las arquitecturas por capas siguen las reglas de los ejemplos: `import type` para los
tipos y nada de parámetros-propiedad, porque Node ejecuta el TypeScript sin compilar.

`tests/add.test.ts` recorre cada elemento en cada framework compatible. La verificación completa
genera 66 proyectos, añade elementos y ejecuta lint (sin formatear antes), test, build y reglas; en
FSD, Clean, SvelteKit, Astro y React Router comprueba además que un import prohibido en lo añadido hace fallar `check:architecture`:

```bash
bun run scripts/verify-add.ts                 # 66 proyectos (unos 35 minutos)
ONLY=react,nest bun run scripts/verify-add.ts
```

## Reglas de dependencias

Las reglas de cada arquitectura están en `src/catalog/rules.ts`. Cada una dice "los archivos de `from`
no pueden importar de `to` (salvo `toNot`)"; son expresiones regulares relativas a la carpeta de código
del framework, o a la raíz si empiezan por `~/`. En `to`/`toNot`, `$1`, `$2`… son los grupos de `from`:
así, "una feature no importa otra" se escribe sin enumerar features
(`from: "features/([^/]+)/"`, `to: "features/"`, `toNot: "features/$1/"`).

- **Criterio:** solo reglas que la propia arquitectura establece claramente. Una regla que salta con
  código correcto hace que el equipo deje de usarlas.
- **Pruebas:** cada regla nueva necesita al menos un caso prohibido y uno permitido en `CASES`
  (`tests/rules.test.ts`), que ejecuta dependency-cruiser de verdad. Los archivos de prueba son `.js`
  porque dependency-cruiser no es compatible con TypeScript 7.0, que usa este repositorio.
- dependency-cruiser se lanza siempre con `bun`: su ejecutable usa `#!/usr/bin/env node`, y un equipo
  sin Node lo haría fallar sin salida (INC-020).

## cabinet.json

Describe la estructura de cada proyecto generado (`src/core/project-file.ts`). Al añadir una opción que
cambie lo que se genera (reglas, ejemplos, extras…):

1. Añádela a `ProjectFile`, a `toProjectFile()`, al esquema de `schema()` y a `KNOWN`.
2. Aplícala en `applyProjectFile()` (`src/commands/new.ts`) como valor por defecto del flag.

Un archivo de una versión más nueva se acepta con un aviso, y sus campos desconocidos se ignoran.
Así, un `cabinet.json` nuevo sigue funcionando con versiones anteriores.

## Autocompletado

Los scripts de `src/completions/` no contienen listas: en cada Tab llaman a
`cabinet __complete <palabras…> @<palabra actual>` y muestran lo que devuelve (`valor\tdescripción`
por línea, o `:files` para completar rutas). Toda la lógica está en `src/core/complete.ts`, así que
para añadir sugerencias a un comando nuevo basta con tocar ese archivo.

- La palabra actual lleva el prefijo `@` porque PowerShell 5 descarta los argumentos vacíos.
- `__complete` se atiende antes de `parseArgs`, que intentaría interpretar los flags de la línea.
- El script de bash debe funcionar en bash 3.2 (el de macOS): no uses `mapfile` ni `"${arr[@]:i:n}"`
  con un `IFS` distinto del normal (junta las palabras en una; INC-014).
- bash y zsh se prueban en `bun test`; fish y PowerShell, en la CI de Linux.

## Actualizaciones

- La última versión se obtiene de la redirección de `/releases/latest` (una petición `HEAD`, sin el
  límite de la API de GitHub). El resultado, incluso si falla, se guarda un día en
  `~/.cabinet/update-check.json`: sin red, el coste es como mucho ~1,5 s una vez al día.
- `cabinet upgrade` elige la estrategia con `upgradeStrategy()` a partir de `detectInstall()`.
- Para la instalación por script, `replaceBinary()` descarga junto al ejecutable, verifica el
  checksum con `checksums.txt` y renombra encima (atómico). En Windows renombra el `.exe` en uso a
  `.old`, que se borra en la siguiente ejecución.
- El repositorio (`ed9408/cabinet`) está en `REPO` (`src/core/update.ts`) y en los instaladores de
  `install/`: si cambia, actualiza ambos.

## Pruebas

- `bun test`: compatibilidades, todas las combinaciones del catálogo, plantillas de usuario,
  detección de idioma, traducciones completas y scripts según el runtime.
- **Smoke test manual** antes de publicar: genera un proyecto por framework con `--install` y ejecuta
  su `build`. Ejemplo:

  ```bash
  cd "$(mktemp -d)"
  bun /ruta/a/cabinet/src/cli.ts new app -f nuxt -a nuxt-layers -y --install
  cd app && bun run build
  ```

- **CI** (`ci.yml`): tests y tipos en Linux, Windows y macOS; bundle npm con Node; arranque real de
  los proyectos `node` (sin framework) y Hono sobre Node, con ejemplos, lint y tests.
- **macOS en la CI:** se prueba en ARM (`macos-latest`) e Intel (`macos-15-intel`), y el trabajo
  **"macOS (ARM o Intel)"** da el resultado: pasa si al menos uno pasó y ninguno falló de verdad. A
  menudo GitHub no asigna equipo a uno de los dos (sobre todo ARM); así no bloquea. Si los dos fallan
  por falta de equipo, vuelve a lanzar los trabajos de macOS (`gh run rerun <id> --failed`).

## Publicar una versión

### Preparación (una sola vez)

- [ ] Ejecutar `git init` y crear el repositorio en GitHub.
- [x] Configurar el usuario de GitHub (`ed9408`) en `README.md`, `install/`, `scripts/homebrew.ts` y `release.yml`.
- [ ] Crear el repositorio `ed9408/homebrew-cabinet` (tap de Homebrew).
- [ ] Definir los secretos del repositorio: `NPM_TOKEN` (publicación en npm) y `HOMEBREW_TAP_TOKEN` (escritura en el tap).
- [x] Licencia MIT (`LICENSE`, `package.json` y la fórmula de Homebrew).

### Cada versión

1. Actualiza `version` en `package.json`.
2. Añade la sección `## [X.Y.Z] - fecha` a [CHANGELOG.md](CHANGELOG.md): será el texto de la release
   de GitHub (si falta, el workflow se detiene antes de publicar nada).
3. Haz commit y push, y espera a que la CI pase: Linux, Windows y el trabajo "macOS (ARM o Intel)".
4. Crea y sube el tag: `git tag vX.Y.Z && git push origin vX.Y.Z`.
5. Tras el workflow, npm puede tardar unos minutos en procesar la versión (INC-013); compruébalo con
   `npm view cabinet-cli version`.

El workflow `release.yml` comprueba que el tag coincide con `package.json`, ejecuta los tests,
compila los ejecutables, crea la release de GitHub con `checksums.txt`, publica `cabinet-cli` en npm
y actualiza la fórmula del tap.

## Seguimiento del trabajo

- [PLAN-DE-TRABAJO.md](PLAN-DE-TRABAJO.md): fases, hitos e incidencias (INC-NNN).
- [ROADMAP.md](ROADMAP.md): mejoras propuestas para próximas versiones.
