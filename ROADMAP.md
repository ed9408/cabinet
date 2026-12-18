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
| Extras: Docker, CI y archivos base | Dockerfile multietapa según el runtime o el tipo (SPA, Next, Nuxt), workflow de GitHub Actions (instala, lint, build, test, `check:architecture`), `.env.example` y EditorConfig. Se dejó para una versión posterior al priorizar linter y tests en la v0.3. | M |
| ✅ Código de ejemplo por capa (`--with-examples`) | Un caso de uso completo (entidad → caso de uso → repositorio → controlador) que muestre cómo se comunican las capas. Muy útil para equipos que adoptan una arquitectura nueva. | M |
| ✅ Alias de rutas por arquitectura | Configurar `@/features`, `@/domain`… en `tsconfig` y en el bundler según la arquitectura elegida. | S |
| ✅ Generación reproducible (`cabinet new --from cabinet.json`) | Guardar las respuestas en un archivo y reutilizarlo: útil para equipos y para CI. | S |

## ✅ v0.4 — Trabajar sobre proyectos existentes (v0.4.0)

| Propuesta | Por qué | Esfuerzo |
| --- | --- | --- |
| ✅ `cabinet add <elemento> <nombre>` | Añadir una feature, un módulo, un bounded context o un slice con la estructura correcta según la arquitectura del proyecto (por ejemplo, `cabinet add feature payments` en FSD, o `cabinet add context billing` en DDD). Convierte a cabinet en una herramienta de uso diario, no solo de arranque. Hecho en dos entregas: arquitecturas por slices, y `resource` y componentes de Atomic en las arquitecturas por capas. | L |
| ✅ Archivo `cabinet.json` en el proyecto generado (hecho en la v0.3) | Guarda el framework y la arquitectura elegidos; es la base de `cabinet add`. | S |

## v0.5 — Catálogo

Alcance decidido (2026-12-18): frontend sin framework, plantillas compartidas y frameworks
personalizados. Los nuevos frameworks y el tipo móvil pasan a la v0.6 por volumen de trabajo.

| Propuesta | Por qué | Esfuerzo |
| --- | --- | --- |
| ✅ Frontend sin framework (Vite + TypeScript) | Completa la opción "sin framework" que ya existe en backend. | S |
| ✅ Plantillas compartidas desde un repositorio | `cabinet templates add <url git>` para que un equipo distribuya sus arquitecturas sin copiar archivos a mano. | M |
| ✅ Frameworks personalizados | Hoy las plantillas de usuario solo pueden añadir arquitecturas; permitir también archivos base propios. | M |

## v0.6 — Más frameworks

| Propuesta | Por qué | Esfuerzo |
| --- | --- | --- |
| Nuevos frameworks | Frontend: Angular, SolidJS. Backend: Fastify, Elysia. Full stack: SvelteKit, Astro, React Router (framework mode). Cada uno con archivos base, alias, reglas, ejemplos, linter, tests y `cabinet add`, verificado con proyectos reales. | M |
| Tipo de proyecto móvil | React Native / Expo con arquitecturas compatibles. | L |

## Mantenimiento

| Propuesta | Por qué | Esfuerzo |
| --- | --- | --- |
| Pasar a TypeScript `^7.1.0` cuando se publique la 7.1 estable | Los proyectos generados usan `^6`: la 7.0 (la que instala hoy `^7`) no es compatible con dependency-cruiser ni con svelte-check, y vue-tsc, Next y el CLI de NestJS aún usan la API de TypeScript que la 7.0 no tiene (INC-003). Con la 7.1 estable: comprobarlo con proyectos reales de cada framework (`build` y `check:architecture`) y, si todo funciona, pasar a `^7.1.0` (no `^7`, que podría instalar la 7.0). | S |

## Distribución

| Propuesta | Por qué | Esfuerzo |
| --- | --- | --- |
| Paquetes para Windows (winget, Scoop) | Instalación y actualización nativas en Windows. | S |
| Ejecutables para Windows ARM64 y Linux musl (Alpine) | Cubrir más plataformas, sobre todo contenedores. | S |
| Firma de código (notarización en macOS, firma en Windows) | Evita los avisos de "desarrollador no identificado" y de SmartScreen. | M |
| Reducir el tamaño del ejecutable | Hoy pesa 85–110 MB porque incluye Bun (INC-005). Investigar opciones de compilación o recomendar npm cuando el tamaño importe. | M |
