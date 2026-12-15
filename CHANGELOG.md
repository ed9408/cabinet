# Cambios

Todas las versiones publicadas de cabinet. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y las versiones, [SemVer](https://semver.org/lang/es/).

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

[0.2.0]: https://github.com/ed9408/cabinet/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/ed9408/cabinet/releases/tag/v0.1.0
