# Roadmap

Mejoras propuestas para próximas versiones de cabinet, ordenadas por prioridad. Es una guía, no un
compromiso: el orden puede cambiar según el uso y los comentarios.

Esfuerzo estimado: **S** (horas) · **M** (días) · **L** (semanas).

## ✅ v0.1 — Primera publicación (publicada)

| Propuesta | Por qué | Esfuerzo |
| --- | --- | --- |
| Publicar v0.1.0 (GitHub Releases, npm, Homebrew) | Es lo que falta para que alguien más pueda instalarla. Ver la lista de preparación en [CONTRIBUTING.md](CONTRIBUTING.md#publicar-una-versión). | S |
| Probar `install.ps1` en la CI de Windows | El instalador de Windows nunca se ha ejecutado de verdad. | S |
| Smoke test periódico de los proyectos generados | Los archivos base usan rangos de versión (`^`); una nueva versión de Vite, Next o Nest puede romper los proyectos generados sin que ningún test lo detecte. Un job semanal que genere, instale y compile cada framework avisaría a tiempo. | M |

## ✅ v0.2 — Experiencia de uso (v0.2.0)

| Propuesta | Por qué | Esfuerzo |
| --- | --- | --- |
| ✅ Detectar los gestores de paquetes instalados | Hoy el gestor por defecto es `bun` aunque no esté instalado. Ofrecer solo los disponibles, como ya se hace con los runtimes, evita errores al instalar. | S |
| ✅ Preferencias guardadas (`~/.cabinet/config.json`) | Recordar gestor, git, instalación de dependencias e idioma para no repetir las mismas respuestas en cada proyecto. | S |
| ✅ Commit inicial tras `git init` | El proyecto queda listo para subir a un repositorio remoto. | S |
| ✅ `cabinet doctor` | Diagnóstico en un comando: versión, runtimes y gestores detectados, git, plantillas inválidas. Facilita el soporte. | S |
| ✅ Autocompletado para zsh, bash, fish y PowerShell | Completar comandos, ids de frameworks y arquitecturas. | M |
| ✅ Aviso de nueva versión y `cabinet upgrade` | Los ejecutables autónomos no se actualizan solos. | M |

## ✅ v0.3 — Más valor en el proyecto generado (v0.3.0)

| Propuesta | Por qué | Esfuerzo |
| --- | --- | --- |
| ✅ Reglas de dependencias entre capas | Generar la configuración de `dependency-cruiser` o `eslint-plugin-boundaries` para que la arquitectura **se cumpla**, no solo se describa (por ejemplo, que `domain` no importe de `infrastructure`, o las reglas de capas de FSD). Es el principal diferenciador frente a otros generadores. | M |
| ✅ Extras: linter/formateador y tests | Biome o ESLint + Prettier por framework, y tests con el runner de cada ecosistema (`--lint`, `--tests`). | M |
| ➡️ Extras: Docker, CI y archivos base | Dockerfile multietapa según el runtime o el tipo (SPA, Next, Nuxt), workflow de GitHub Actions (instala, lint, build, test, `check:architecture`), `.env.example` y EditorConfig. Se dejó para una versión posterior al priorizar linter y tests en la v0.3. **Pasa al [sistema de plugins](#v07--sistema-de-plugins-en-estudio)** como plugin de infraestructura. | M |
| ✅ Código de ejemplo por capa (`--with-examples`) | Un caso de uso completo (entidad → caso de uso → repositorio → controlador) que muestre cómo se comunican las capas. Muy útil para equipos que adoptan una arquitectura nueva. | M |
| ✅ Alias de rutas por arquitectura | Configurar `@/features`, `@/domain`… en `tsconfig` y en el bundler según la arquitectura elegida. | S |
| ✅ Generación reproducible (`cabinet new --from cabinet.json`) | Guardar las respuestas en un archivo y reutilizarlo: útil para equipos y para CI. | S |

## ✅ v0.4 — Trabajar sobre proyectos existentes (v0.4.0)

| Propuesta | Por qué | Esfuerzo |
| --- | --- | --- |
| ✅ `cabinet add <elemento> <nombre>` | Añadir una feature, un módulo, un bounded context o un slice con la estructura correcta según la arquitectura del proyecto (por ejemplo, `cabinet add feature payments` en FSD, o `cabinet add context billing` en DDD). Convierte a cabinet en una herramienta de uso diario, no solo de arranque. Hecho en dos entregas: arquitecturas por slices, y `resource` y componentes de Atomic en las arquitecturas por capas. | L |
| ✅ Archivo `cabinet.json` en el proyecto generado (hecho en la v0.3) | Guarda el framework y la arquitectura elegidos; es la base de `cabinet add`. | S |

## ✅ v0.5 — Catálogo (v0.5.0)

Alcance decidido (2026-12-18): frontend sin framework, plantillas compartidas y frameworks
personalizados. Los nuevos frameworks y el tipo móvil pasan a la v0.6 por volumen de trabajo.

| Propuesta | Por qué | Esfuerzo |
| --- | --- | --- |
| ✅ Frontend sin framework (Vite + TypeScript) | Completa la opción "sin framework" que ya existe en backend. | S |
| ✅ Plantillas compartidas desde un repositorio | `cabinet templates add <url git>` para que un equipo distribuya sus arquitecturas sin copiar archivos a mano. | M |
| ✅ Frameworks personalizados | Hoy las plantillas de usuario solo pueden añadir arquitecturas; permitir también archivos base propios. | M |

## v0.6 — Más frameworks (los nuevos frameworks se publican en la v0.5.0)

Decidido (2026-12-28): los nuevos frameworks se publican junto con la v0.5 en una sola versión, para
no publicar cada mejora por separado. Orden: backend (Fastify ✅, Elysia ✅), SolidJS ✅, full stack (SvelteKit ✅, Astro ✅, React Router ✅) y
Angular ✅ al final. El tipo móvil sigue pendiente.

| Propuesta | Por qué | Esfuerzo |
| --- | --- | --- |
| ✅ Nuevos frameworks | Frontend: ✅ Angular, ✅ SolidJS. Backend: ✅ Fastify, ✅ Elysia. Full stack: ✅ SvelteKit, ✅ Astro, ✅ React Router (framework mode). Cada uno con archivos base, alias, reglas, ejemplos, linter, tests y `cabinet add`, verificado con proyectos reales. | M |
| Tipo de proyecto móvil | React Native / Expo con arquitecturas compatibles. | L |

## v0.7 — Sistema de plugins (en estudio)

Sugerencias recibidas (2026-12-18): usar cabinet para crear librerías, para preparar proyectos con
flujos de trabajo con agentes de IA (SDD, ODD o uno propio) y para preparar la infraestructura de
despliegue, todo ello como plugins. Va al final, después de los nuevos frameworks (v0.6): así los
plugins propios (infraestructura, agentes) cubren desde el principio el catálogo completo.

Enfoque propuesto, por fases (pendiente de validar):

1. **Plugins declarativos.** Un plugin es un paquete de datos con un manifiesto `cabinet-plugin.json`:
   id, versión, versiones de cabinet compatibles y lo que aporta (arquitecturas, frameworks, elementos
   de `cabinet add` y **complementos**: archivos, scripts y dependencias que se añaden a un proyecto
   según su tipo, framework o runtime, con sus propias preguntas). Se instala desde un repositorio git
   (como las plantillas compartidas) o desde npm. No ejecuta código, igual que las plantillas actuales.
2. **Plugins propios de cabinet** construidos con esa misma API (infraestructura y agentes), que
   sirven para validarla antes de abrirla a terceros.
3. **Plugins con código** (hooks en JavaScript/TypeScript), solo si los declarativos se quedan cortos:
   exigen confirmación explícita al instalarlos, porque ejecutan código de terceros.

| Propuesta | Por qué | Esfuerzo |
| --- | --- | --- |
| Formato de plugin y `cabinet plugins add/update/remove/list` | Agrupa en un paquete versionado lo que hoy son plantillas sueltas, y añade los complementos. Instalación desde git (`cabinet plugins add <url git>`) o npm (`cabinet plugins add npm:<paquete>`). Las plantillas actuales siguen funcionando. `cabinet.json` registra los plugins, sus versiones y las opciones usadas, para `--from`. | L |
| Aplicar complementos a proyectos existentes (`cabinet plugins apply <id>`) | Como `cabinet add`, pero para piezas transversales (Docker, CI, agentes): no hay que regenerar el proyecto. | M |
| Plugin de infraestructura | Sustituye al extra pendiente de la v0.3: Dockerfile multietapa según runtime y tipo (Bun, Node, SPA estática, Next standalone, Nuxt), `.dockerignore`, `docker-compose`, workflow de CI (instala, lint, build, test, `check:architecture`) y `.env.example`. Necesita verificarse construyendo las imágenes. | M |
| Plugin de desarrollo con agentes | Estructura de trabajo para agentes: **SDD** (Spec-Driven Development: `specs/`, plantillas de especificación, plan y tareas), **ODD** (Organic Driven Development; su estructura concreta está por definir) y flujos propios definidos por el usuario con el mismo formato. Genera las instrucciones del proyecto para los agentes principales (Claude Code, GitHub Copilot, Cursor, Codex y Antigravity), cada uno en su formato, a partir de una única fuente; otros agentes se pueden añadir con el mismo mecanismo. Esas instrucciones se construyen con la arquitectura y las reglas de dependencias del proyecto, que cabinet ya conoce. | L |
| Tipo de proyecto "librería" | Librerías de TypeScript: build con tipos (`.d.ts`), `exports` en `package.json`, tests y publicación en npm, con arquitecturas para librerías. Como el tipo de proyecto forma parte del núcleo (compatibilidades, asistente, `cabinet add`), se propone hacerlo primero en el núcleo y permitir más adelante que un plugin aporte tipos nuevos. | M |

Decidido (2026-12-18): ODD = Organic Driven Development; instrucciones para Claude Code, GitHub
Copilot, Cursor, Codex y Antigravity, ampliables a otros agentes; distribución por git y por npm;
los plugins van después de la v0.6.

Por definir: la estructura de trabajo de ODD (carpetas, documentos y comandos que genera) y el
formato de instrucciones de cada agente en el momento de implementarlo, porque cambian a menudo.

## Mantenimiento

| Propuesta | Por qué | Esfuerzo |
| --- | --- | --- |
| Pasar a Solid 2 cuando su compilador sea estable | Los proyectos de SolidJS usan Solid 1.9: Solid 2 ya es `latest` en npm, pero `vite-plugin-solid` 3 y `babel-preset-solid` 2 siguen en pruebas, y el plugin estable solo admite Solid 1 (INC-024). Cuando salgan estables: actualizar las versiones, revisar el componente de Atomic y verificar con `verify-extras` y `verify-add`. | S |
| Pasar a TypeScript `^7.1.0` cuando se publique la 7.1 estable | Los proyectos generados usan `^6`: la 7.0 (la que instala hoy `^7`) no es compatible con dependency-cruiser ni con svelte-check, y vue-tsc, Next y el CLI de NestJS aún usan la API de TypeScript que la 7.0 no tiene (INC-003). Con la 7.1 estable: comprobarlo con proyectos reales de cada framework (`build` y `check:architecture`) y, si todo funciona, pasar a `^7.1.0` (no `^7`, que podría instalar la 7.0). | S |

## Distribución

| Propuesta | Por qué | Esfuerzo |
| --- | --- | --- |
| Paquetes para Windows (winget, Scoop) | Instalación y actualización nativas en Windows. | S |
| Ejecutables para Windows ARM64 y Linux musl (Alpine) | Cubrir más plataformas, sobre todo contenedores. | S |
| Firma de código (notarización en macOS, firma en Windows) | Evita los avisos de "desarrollador no identificado" y de SmartScreen. | M |
| Reducir el tamaño del ejecutable | Hoy pesa 85–110 MB porque incluye Bun (INC-005). Investigar opciones de compilación o recomendar npm cuando el tamaño importe. | M |
