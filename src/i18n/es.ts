const list = (items: string[]) => items.join(", ") || "ninguna";

export const es = {
  newProject: "Nuevo proyecto",
  tagline: "Estructura tus proyectos a partir de una arquitectura",

  // Validaciones del generador
  nameRequired: "El nombre es obligatorio.",
  nameTooLong: "El nombre es demasiado largo.",
  nameFormat: "Usa minúsculas, números, '-', '_' o '.', empezando por letra o número.",
  invalidName: (name: string, reason: string) => `Nombre inválido "${name}": ${reason}`,
  invalidPath: (path: string) => `Ruta no permitida en la plantilla: "${path}"`,
  compositeNeeds: (fw: string, key: string) => `${fw} necesita elegir framework y arquitectura para "${key}".`,
  invalidSubFramework: (id: string, type: string, key: string) =>
    `"${id}" no es un framework ${type} válido para apps/${key}.`,
  dirNotEmpty: (dir: string) => `El directorio "${dir}" ya existe y no está vacío.`,

  // Documentación generada
  layerNote: (arch: string) =>
    `> Capa de la arquitectura **${arch}**. Ver \`ARCHITECTURE.md\` en la raíz de la app.`,
  archDocTitle: (arch: string) => `Arquitectura: ${arch}`,
  archDocGeneratedWith: "Generado con",
  archDocStructure: "Estructura",
  archDocFolder: "Carpeta",
  archDocResponsibility: "Responsabilidad",
  archDocImports: "Imports",
  archDocAlias: (alias: string, srcDir: string, example: string) =>
    `Usa el alias \`${alias}\` para importar desde \`${srcDir}/\` sin rutas relativas largas:\n\n` +
    `\`\`\`ts\nimport { … } from "${example}";\n\`\`\``,
  archDocAliasExtension: (ext: string) =>
    `Incluye la extensión \`${ext}\` en los imports, también con el alias: Node.js la exige en módulos ES (\`NodeNext\`).`,
  archDocNoAlias: (reason: string) => `Este proyecto usa rutas relativas (\`./\`, \`../\`): ${reason}`,
  readmeIntro: (framework: string) =>
    `Proyecto ${framework} generado con **cabinet**. La organización de carpetas se describe en\n` +
    `[ARCHITECTURE.md](./ARCHITECTURE.md) y cada capa tiene su propio README.`,
  readmeUsage: "Uso",
  serverListening: "Servidor en",
  sveltekitAdapterHint: "adapter-auto detecta la plataforma de despliegue; cámbialo por adapter-node, adapter-static… si despliegas en otra (https://svelte.dev/docs/kit/adapters)",
  sveltekitLibIndex: "Código compartido de la app. Se importa con el alias #lib (p. ej. \"#lib/domain/user.js\").",
  astroAdapterHint: "Servidor de Node (también funciona con Bun). Las páginas son estáticas salvo las que exportan prerender = false. Otros despliegues: https://docs.astro.build/en/guides/on-demand-rendering/",
  reactRouterSsrHint: "Renderizado en servidor (SSR). Con ssr: false la app es una SPA y no hay loaders ni actions de servidor.",
  reactRouterRoutesHint: "Rutas por archivos en app/routes (convención flat routes): _index.tsx es /, api.users.ts es /api/users.",
  angularStyles: "Estilos globales de la aplicación.",
  sharedComment: "Tipos y utilidades compartidos entre apps/web y apps/api.",
  httpsHint: "Para HTTPS",
  wrapperTypeDoc:
    "Envuelve el tipo de un parámetro inyectado con forwardRef para que el metadato `design:paramtypes`\n" +
    "no haga referencia directa a la clase. Necesario en dependencias circulares cuando el código\n" +
    "lo transpila Bun (`bun src/main.ts`, `bun --watch`, `bun build`) o SWC.",
  wrapperTypeReadme:
    "Tipos compartidos por toda la aplicación.\n\n" +
    "`WrapperType<T>` evita el error `Cannot access 'X' before initialization` en dependencias circulares\n" +
    "(`forwardRef`) cuando Bun o SWC transpilan el código directamente:\n\n" +
    "```ts\n" +
    "constructor(@Inject(forwardRef(() => BService)) private readonly b: WrapperType<BService>) {}\n" +
    "```\n\n" +
    "Con los scripts generados (`nest build` / `nest start`, que compilan con `tsc`) no es obligatorio,\n" +
    "pero usarlo hace el código portable a cualquier transpilador.",

  // Registro
  unknownFramework: (id: string, valid: string[]) => `Framework desconocido: "${id}". Disponibles: ${list(valid)}`,
  unknownArch: (id: string, valid: string[]) => `Arquitectura desconocida: "${id}". Disponibles: ${list(valid)}`,
  incompatibleArch: (arch: string, fw: string, valid: string[]) =>
    `La arquitectura "${arch}" no es compatible con ${fw}. Compatibles: ${list(valid)}`,

  // Runtimes
  runtimeMissing: (runtime: string) =>
    `No se encontró "${runtime}" en este equipo; el proyecto se generará, pero necesitarás instalarlo para ejecutarlo.`,
  runtimeHidden: (runtimes: string[]) =>
    `Opciones sin framework ocultas porque no se encontró ${runtimes.join(" ni ")} en el PATH.`,
  notDetected: "no detectado",
  pmHidden: (pms: string[]) => `Gestores de paquetes no detectados (no se ofrecen): ${pms.join(", ")}.`,
  pmNoneDetected: "No se detectó ningún gestor de paquetes (bun, npm, pnpm); podrás generar el proyecto, pero no instalar dependencias.",
  pmMissing: (pm: string) =>
    `No se encontró "${pm}" en este equipo; el proyecto se generará, pero necesitarás instalarlo para instalar dependencias.`,
  pmMissingInstall: (pm: string) => `No se pueden instalar las dependencias con "${pm}": no está instalado en este equipo.`,

  // Procesos
  execFailed: (cmd: string, reason: string) => `No se pudo ejecutar "${cmd}": ${reason}`,
  execExitCode: (cmd: string, code: number | null) => `"${cmd}" terminó con código ${code}`,

  // Prompts
  cancelled: "Operación cancelada.",
  yes: "Sí",
  no: "No",
  invalidFlagValue: (flag: string, value: string, valid: string[]) =>
    `Valor inválido para --${flag}: "${value}". Opciones: ${list(valid)}`,
  missingFlag: (flag: string, valid: string[]) => `Falta --${flag}. Opciones: ${list(valid)}`,
  missingName: "Falta el nombre del proyecto: cabinet new <nombre>",
  askName: "Nombre del proyecto",
  namePlaceholder: "mi-proyecto",
  frameworkTypeMismatch: (fw: string, type: string, given: string) =>
    `"${fw}" es un framework ${type}, no ${given}.`,
  askType: "Tipo de proyecto",
  askFramework: "Framework",
  askArch: "Arquitectura",
  forApp: (path: string) => `para ${path}`,
  askPm: "Gestor de paquetes",
  askGit: "¿Inicializar un repositorio git?",
  askInstall: (pm: string) => `¿Instalar dependencias con ${pm}?`,
  askCommit: "¿Crear el commit inicial?",
  commitNeedsGit: "--commit requiere inicializar git (--git o la preferencia git = true).",
  commitMessage: (stack: string) => `chore: estructura inicial (${stack}) generada con cabinet`,
  committing: "Creando el commit inicial",
  commitSkipped: (reason: string, dir: string) =>
    `No se creó el commit inicial (el proyecto sí se generó): ${reason}\n  Para crearlo a mano: cd ${dir} && git add -A && git commit -m "chore: estructura inicial"`,
  commitNoIdentity:
    'git no tiene tu nombre y correo configurados. Configúralos con:\n  git config --global user.name "Tu Nombre"\n  git config --global user.email "tu@correo.com"',
  askCreate: (name: string) => `¿Crear el proyecto en ./${name}?`,
  dryRunSummary: (files: number, layers: number) =>
    `${files} archivos, ${layers} capas (simulación: no se escribió nada).`,
  structure: "Estructura",
  generating: "Generando estructura",
  initGit: "Inicializando git",
  installing: (pm: string) => `Instalando dependencias con ${pm}`,
  nextSteps: "Siguientes pasos",
  created: (name: string) => `Proyecto ${name} creado. La arquitectura está documentada en ARCHITECTURE.md`,
  createdAt: (dir: string) => `Proyecto creado en ${dir}`,

  // list
  invalidType: (type: string, valid: string[]) => `Tipo inválido "${type}". Opciones: ${list(valid)}`,
  only: "solo",
  cannotList: (what: string) => `No se puede listar "${what}". Usa: cabinet list [frameworks|archs]`,

  // templates
  tplDirectory: "Directorio",
  tplNone: "No hay plantillas personalizadas. Crea una con: cabinet templates init <id>",
  tplInitUsage: "Uso: cabinet templates init <id>  (minúsculas, números y '-')",
  tplExists: (file: string) => `Ya existe ${file}`,
  tplCreated: (file: string) => `Plantilla creada: ${file}\nEdítala y compruébala con: cabinet templates validate ${file}`,
  tplValidateUsage: "Uso: cabinet templates validate <archivo.json>",
  tplValid: (id: string, name: string) => `Plantilla válida: ${id} (${name})`,
  tplInvalid: (errors: string[]) => `Plantilla inválida:\n  - ${errors.join("\n  - ")}`,
  tplUnknownSub: (sub: string) => `Subcomando desconocido "${sub}". Usa: list | path | init <id> | validate <archivo> | add <url git> | update [nombre] | remove <nombre>`,
  tplSkipped: (path: string, errors: string[]) => `Plantilla omitida ${path}:\n  - ${errors.join("\n  - ")}`,
  tplOverrides: (id: string, source: string) =>
    `La plantilla "${id}" (${source}) sustituye a la arquitectura interna con el mismo id.`,
  tplDuplicate: (id: string, first: string, second: string) =>
    `Dos plantillas usan el id "${id}": se usa ${second} en lugar de ${first}.`,
  tplRepoBadName: (name: string) =>
    `Nombre de repositorio no válido "${name}": usa minúsculas, números, '.', '_' o '-' (o indica otro con --name).`,
  tplRepoExists: (name: string) =>
    `Ya hay un repositorio de plantillas "${name}". Actualízalo con cabinet templates update ${name}, o usa --name para instalarlo con otro nombre.`,
  tplRepoNotFound: (name: string) => `No hay ningún repositorio de plantillas "${name}". Consulta los instalados con cabinet templates list.`,
  tplRepoNoTemplates: (errors: string[]) =>
    `El repositorio no contiene ninguna plantilla válida (se buscan JSON en su raíz y en templates/); no se ha instalado.${errors.length ? `\n  - ${errors.join("\n  - ")}` : ""}`,
  tplAddUsage: "Uso: cabinet templates add <url git> [--name <nombre>] [--ref <rama|tag>]",
  tplRemoveUsage: "Uso: cabinet templates remove <nombre>",
  tplCloning: (url: string) => `Clonando ${url}…`,
  tplRepoAdded: (name: string, ids: string[]) => `Repositorio "${name}" añadido con ${ids.length} plantilla(s): ${ids.join(", ")}`,
  tplRepoUpdated: (name: string, before: string, after: string) =>
    before === after ? `${name}: ya estaba al día (${after})` : `${name}: actualizado ${before} → ${after}`,
  tplRepoRemoved: (name: string) => `Repositorio "${name}" eliminado.`,
  tplNoRepos: "No hay repositorios de plantillas. Añade uno con: cabinet templates add <url git>",
  tplRepos: "Repositorios",
  tplTemplates: "Plantillas",
  tplAliasRule: 'el alias debe terminar en "/" (p. ej. "@/" o "~/")',
  tplPackageJsonRule: "debe incluir un package.json con JSON válido",
  tplFrameworkTag: "framework",
  tplExampleFrameworkName: "Mi framework",
  tplExampleFrameworkDescription: "Archivos base del equipo para proyectos backend con TypeScript.",
  tplJsonError: (reason: string) => `No se pudo leer el JSON: ${reason}`,
  tplInvalidRegex: (what: string) => `expresión regular inválida (${what})`,
  tplPathRule: "la ruta no puede ser absoluta ni contener '..'",
  tplElementPathRule: "la ruta del elemento debe incluir {{name}} (o {{Name}})",
  tplIdRule: "usa minúsculas, números y '-'",
  tplUnknownFrameworks: (ids: string[]) => `frameworks: desconocidos (${ids.join(", ")})`,
  tplExampleName: "Mi arquitectura",
  tplExampleDescription: "Describe aquí cuándo usar esta arquitectura.",
  tplExampleCore: "Lógica de negocio.",
  tplExampleAdapters: "Integraciones con el exterior.",

  // config
  configUnknownKey: (key: string, valid: string[]) => `Preferencia desconocida: "${key}". Disponibles: ${list(valid)}`,
  configInvalidValue: (key: string, value: string, valid: string[]) =>
    `Valor inválido para ${key}: "${value}". Opciones: ${list(valid)}`,
  configCorrupt: (path: string, reason: string) => `Se ignoran las preferencias de ${path}: no es un JSON válido (${reason}).`,
  configFile: "Archivo",
  configDescriptions: {
    pm: "Gestor de paquetes por defecto",
    git: "Inicializar un repositorio git",
    install: "Instalar dependencias",
    commit: "Crear el commit inicial (requiere git)",
    lang: "Idioma de la interfaz",
    updates: "Avisar de nuevas versiones",
    rules: "Generar reglas de dependencias entre capas",
    examples: "Incluir código de ejemplo por capa",
    lint: "Linter y formateador por defecto",
    tests: "Añadir tests",
  },
  configDefaults: {
    pm: "el primero instalado (bun → npm → pnpm)",
    git: "se pregunta; con -y, no",
    install: "se pregunta; con -y, no",
    commit: "se pregunta; con -y, no",
    lang: "idioma del sistema",
    updates: "sí (como mucho una consulta al día)",
    rules: "sí",
    examples: "se pregunta (No); con -y, no",
    lint: "se pregunta (Ninguno); con -y, ninguno",
    tests: "se pregunta (No); con -y, no",
  },
  configUnsetLabel: "sin definir",
  configSaved: (key: string, value: string) => `Preferencia guardada: ${key} = ${value}`,
  configRemoved: (key: string) => `Preferencia eliminada: ${key} (se usará el valor por defecto)`,
  configUsage: "Uso: cabinet config [list | get <clave> | set <clave> <valor> | unset <clave> | path]",
  configMenu: "¿Qué preferencia quieres cambiar?",
  configExit: "Salir",
  configNoPreference: "Sin preferencia (valor por defecto)",
  configAskValue: (key: string) => `Valor para ${key}`,
  configTitle: "Preferencias",
  prefPmMissing: (pm: string, fallback: string) =>
    `Tu gestor de paquetes preferido ("${pm}") no está instalado; se usará "${fallback}".`,

  // doctor
  doctor: {
    title: "Diagnóstico",
    sections: {
      cabinet: "cabinet",
      language: "Idioma",
      runtimes: "Runtimes",
      pms: "Gestores de paquetes",
      git: "git",
      prefs: "Preferencias",
      templates: "Plantillas",
    },
    install: {
      homebrew: "instalado con Homebrew",
      script: "instalado con el script de instalación",
      npm: "instalado como paquete npm (cabinet-cli)",
      source: "ejecutado desde el código fuente",
    },
    lang: (lang: string, source: string) => `${lang === "es" ? "español" : "inglés"} · ${source}`,
    langSources: {
      env: "variable CABINET_LANG",
      config: "preferencia lang",
      system: (locale: string) => `idioma del sistema (${locale})`,
    },
    missing: (tool: string) => `${tool}: no detectado`,
    noBun: "bun no detectado: no se ofrecerán proyectos `bun` sin framework",
    noNode: "node no detectado: no se ofrecerán proyectos `node` sin framework",
    nodeTooOld: (v: string) => `node ${v}: los proyectos \`node\` sin framework requieren Node ≥ 22.18`,
    noPm: "ningún gestor de paquetes detectado: no se podrán instalar dependencias",
    prefPmMissing: (pm: string) => `la preferencia pm = ${pm} no está instalada; se usará otro gestor`,
    noGit: "git no detectado: no se podrá inicializar el repositorio",
    // Sin el correo: la salida de doctor está pensada para pegarse en reportes públicos.
    identity: (name: string) => `nombre y correo configurados (${name})`,
    noIdentity: "git sin nombre o correo: el commit inicial fallará (git config --global user.name / user.email)",
    noPrefs: (path: string) => `sin preferencias guardadas (${path})`,
    prefs: (summary: string, path: string) => `${summary} (${path})`,
    templates: (n: number, dir: string) => `${n} ${n === 1 ? "plantilla personalizada" : "plantillas personalizadas"} (${dir})`,
    ok: "Todo correcto.",
    summary: (warnings: number) => `${warnings} ${warnings === 1 ? "aviso" : "avisos"}.`,
  },

  // completion
  completionUsage: (shells: string[]) =>
    `Uso: cabinet completion <${shells.join("|")}>. Imprime el script de autocompletado; consulta el README para instalarlo.`,

  // upgrade
  updateAvailable: (current: string, latest: string) =>
    `Hay una nueva versión de cabinet: ${current} → ${latest}. Actualízala con: cabinet upgrade`,
  upgradeChecking: "Buscando la última versión",
  upgradeOffline: "No se pudo consultar la última versión publicada (¿sin conexión?).",
  upgradeUpToDate: (v: string) => `Ya tienes la última versión (${v}).`,
  upgradeAvailable: (current: string, latest: string) => `Nueva versión disponible: ${current} → ${latest}`,
  upgradeHow: (how: string) => `Para actualizar: ${how}`,
  upgradeConfirm: (latest: string) => `¿Actualizar a la versión ${latest}?`,
  upgradeRunning: (cmd: string) => `Ejecutando: ${cmd}`,
  upgradeDone: (v: string) => `cabinet actualizado a la versión ${v}.`,
  upgradeDownloading: (asset: string) => `Descargando ${asset}`,
  upgradeEphemeral: "Estás usando npx/bunx, que ya ejecuta la última versión publicada: no hay nada que actualizar.",
  upgradeSource: "Estás ejecutando cabinet desde el código fuente: actualízalo con git pull.",
  upgradeUnsupported: (platform: string) =>
    `No hay ejecutable publicado para ${platform}; instala cabinet con npm: npm install -g cabinet-cli`,
  upgradeDownloadFailed: (url: string, status: number) => `No se pudo descargar ${url} (HTTP ${status}).`,
  upgradeNoChecksum: (asset: string) => `La release no incluye el checksum de ${asset}; por seguridad no se actualiza.`,
  upgradeChecksumMismatch: (asset: string) => `El checksum de ${asset} no coincide; por seguridad no se actualiza.`,
  upgradeNoPermission: (dir: string) =>
    `No hay permiso para escribir en ${dir}. Ejecuta el comando con permisos de administrador (p. ej. sudo cabinet upgrade).`,
  upgradeCommandFailed: (cmd: string) => `"${cmd}" falló; revisa la salida anterior.`,

  // --from (cabinet.json)
  fromNotFound: (path: string) => `No se encontró el archivo ${path}.`,
  fromInvalidJson: (path: string, reason: string) => `${path} no es un JSON válido: ${reason}`,
  fromInvalid: (path: string, errors: string[]) => `${path} no es una configuración de cabinet válida:\n  - ${errors.join("\n  - ")}`,
  fromNewerVersion: (file: string, current: string) =>
    `cabinet.json lo generó cabinet ${file} y tienes la ${current}: puede usar opciones que esta versión no conoce (actualiza con cabinet upgrade).`,
  fromUnknownKeys: (keys: string[]) => `Se ignoran campos que esta versión no conoce: ${keys.join(", ")}.`,
  fromMissingTemplates: (ids: string[]) =>
    `El proyecto usa plantillas personalizadas que no tienes instaladas: ${ids.join(", ")}. Cópialas a la carpeta de plantillas (cabinet templates path).`,
  archDocReproduce:
    "La configuración con la que se generó este proyecto está en `cabinet.json`. Para crear otro igual:\n\n" +
    "```bash\ncabinet new <nombre> --from cabinet.json\n```",
  archDocReproduceTitle: "Reproducir este proyecto",

  // reglas de dependencias
  ruleNoCycles: "No hay dependencias circulares entre módulos (aviso, no error).",
  archDocRulesTitle: "Reglas de dependencias",
  archDocRulesIntro: (cmd: string) =>
    `Estas reglas hacen que la arquitectura se cumpla, no solo que se describa. Se comprueban con ` +
    `[dependency-cruiser](https://github.com/sverweij/dependency-cruiser): ejecuta \`${cmd}\` (por ejemplo, en CI). ` +
    `Cada violación indica el archivo y el import que la rompe.`,
  archDocRule: "Regla",
  archDocRuleForbids: "Qué garantiza",
  archDocRulesEdit: (file: string) => `Para ajustarlas o añadir otras, edita \`${file}\`.`,
  rulesNone: "La arquitectura no define reglas de dependencias; solo se comprueban las dependencias circulares.",

  // código de ejemplo
  askExamples: "¿Incluir código de ejemplo por capa?",
  archDocExamplesTitle: "Código de ejemplo",
  archDocExamplesTry: "Pruébalo con el servidor en marcha:",
  archDocExamplesNote:
    "Es un punto de partida: los datos se guardan en memoria y se pierden al reiniciar. Sustituye el repositorio por tu base de datos y borra lo que no necesites.",

  // extras
  askLint: "Linter y formateador",
  lintNone: "Ninguno",
  lintBiome: "Biome (lint y formato en una sola herramienta)",
  lintEslint: "ESLint + Prettier",
  askTests: "¿Añadir tests?",
  testPlaceholder: "Test inicial: sustitúyelo por los tuyos.",
  formatting: "Aplicando el formato del linter",
  extrasDocTitle: "Calidad del código",
  extrasDocLint: (cmd: string, fmt: string) => `- \`${cmd}\`: revisa el código y su formato · \`${fmt}\`: aplica el formato.`,
  extrasDocFormatFirst: (fmt: string) => `  Si instalas las dependencias a mano, ejecuta antes \`${fmt}\`.`,
  extrasDocTests: (cmd: string, runner: string) => `- \`${cmd}\`: ejecuta los tests (${runner}) de la carpeta \`tests/\`.`,

  // cli
  unknownCommand: (cmd: string) => `Comando desconocido "${cmd}". ¿Querías decir: cabinet new ${cmd}?`,
  helpHint: "Ayuda: cabinet --help",
  // cabinet add
  addUsage: "Uso: cabinet add <elemento> <nombre> [--app web|api] [--dry-run]",
  addNoProject: (file: string) =>
    `No se encontró ${file} en esta carpeta ni en las superiores. Ejecuta cabinet add dentro de un proyecto generado con cabinet.`,
  addNoElements: (arch: string) => `La arquitectura ${arch} no tiene elementos para añadir con cabinet add.`,
  addAppNotMonorepo: "--app solo se usa en un monorepo (elige apps/web o apps/api).",
  addUnknownElement: (id: string, available: string[]) =>
    `Elemento desconocido "${id}". Disponibles en este proyecto: ${list(available)}.`,
  addAmbiguous: (id: string, apps: string[]) =>
    `"${id}" existe en varias apps (${list(apps)}): indica cuál con --app ${apps.join("|")}.`,
  addMissingElement: (available: string[]) =>
    `Indica qué añadir: cabinet add <elemento> <nombre>. Disponibles en este proyecto: ${list(available)}.`,
  addMissingName: (id: string) => `Indica el nombre: cabinet add ${id} <nombre>.`,
  addAskElement: "¿Qué quieres añadir?",
  addAskName: (id: string) => `Nombre del elemento (${id})`,
  addNameFormat: "usa minúsculas, números y guiones, empezando por letra (kebab-case, p. ej. user-profile).",
  addNameSegments: (n: number) =>
    `indica ${n} partes separadas por "/" en kebab-case (p. ej. users/delete-user).`,
  addNameMultiWord: (name: string) =>
    `en Vue los componentes llevan al menos dos palabras (guía de estilo de Vue, regla vue/multi-word-component-names): p. ej. base-${name}.`,
  addNameGlobal: (name: string) => `"${name}" coincide con un global de JavaScript; usa otro nombre (p. ej. app-${name.toLowerCase()}).`,
  addCreatedIn: (id: string, name: string) => `✔ Añadido ${id} "${name}"`,
  addDryRunSummary: (files: number) => `${files} archivos (simulación: no se escribió nada).`,
  addNoFilesForFramework: (id: string, fw: string) =>
    `"${id}" no tiene archivos para ${fw}: añade sus archivos a mano o defínelos en una plantilla (elements).`,
  addExists: (path: string) => `"${path}" ya existe: no se ha modificado nada.`,
  addCreated: (id: string, name: string, path: string) => `✔ Añadido ${id} "${name}" en ${path}`,
  addNestWillRegister: (cls: string, file: string) => `Se registrará ${cls} en ${file}.`,
  addNestRegistered: (cls: string, file: string) => `${cls} registrado en ${file}.`,
  addNestManual: (cls: string, file: string, importLine: string) =>
    `No se pudo registrar ${cls} en ${file} automáticamente. Añádelo a mano:\n  ${importLine}\n  @Module({ imports: [${cls}] })`,
  addNext: (commands: string[]) => `Siguiente paso:\n  ${commands.join("\n  ")}`,
  archDocAddName: "<nombre>",
  archDocAddNameNested: "<área>/<nombre>",
  archDocAddCommand: "Comando",
  archDocAddWhat: "Qué añade",
  archDocAddTitle: "Añadir elementos",
  archDocAdd: "Para añadir nuevos elementos con la estructura de esta arquitectura, ejecuta desde el proyecto:",

  help: (b: (s: string) => string) => `
${b("Uso")}
  cabinet                         Asistente interactivo
  cabinet new [nombre] [opciones] Crea un proyecto (pregunta lo que falte)
  cabinet add [elemento] [nombre] Añade una feature, módulo, contexto… al proyecto actual
                                  con la estructura de su arquitectura (lee su cabinet.json)
  cabinet list [frameworks|archs] Muestra frameworks y arquitecturas compatibles
  cabinet templates [list|path|init <id>|validate <archivo>]
                                  Gestiona plantillas de arquitectura personalizadas
                                  (init <id> --kind framework: plantilla de framework)
  cabinet templates add <url git> [--name <nombre>] [--ref <rama|tag>]
                                  Instala las plantillas de un repositorio git (de tu equipo)
  cabinet templates update [nombre] | remove <nombre>
                                  Actualiza o elimina repositorios de plantillas
  cabinet doctor                  Diagnóstico del entorno (útil al reportar un problema)
  cabinet completion <shell>      Script de autocompletado: bash, zsh, fish, powershell
  cabinet upgrade [--check]       Actualiza cabinet a la última versión (--check: solo comprueba)
  cabinet config [list|get|set|unset|path]
                                  Preferencias: pm, git, install, commit, lang, updates, rules, examples, lint, tests (sin argumentos: editor interactivo)

${b("Opciones de new")}
  -t, --type <tipo>          frontend | backend | fullstack
  -f, --framework <id>       Framework (ver: cabinet list). bun / node = backend sin framework
  -a, --arch <id>            Arquitectura compatible con el framework
      --web-framework <id>   Monorepo: framework de apps/web
      --web-arch <id>        Monorepo: arquitectura de apps/web
      --api-framework <id>   Monorepo: framework de apps/api
      --api-arch <id>        Monorepo: arquitectura de apps/api
      --pm <gestor>          bun | npm | pnpm (por defecto: el primero instalado)
      --git / --no-git       Inicializar (o no) un repositorio git
      --commit / --no-commit Crear (o no) el commit inicial (requiere git)
      --install / --no-install
                             Instalar (o no) dependencias
      --lint <linter>        biome | eslint (ESLint + Prettier) | none (por defecto: none)
      --tests / --no-tests   Añadir (o no) tests con el runner de cada ecosistema (por defecto: no)
      --with-examples / --no-examples
                             Incluir (o no) código de ejemplo por capa (por defecto: no)
      --rules / --no-rules   Generar (o no) las reglas de dependencias entre capas (por defecto: sí)
      --from <archivo>       Reutiliza las elecciones de un cabinet.json (los flags tienen prioridad)
      --dry-run              Muestra la estructura sin escribir nada
  -y, --yes                  Sin preguntas: falla si falta alguna opción obligatoria

${b("Opciones de add")}
      --app <web|api>        Monorepo: app donde se añade (por defecto, la de la carpeta actual)
      --dry-run              Muestra lo que se añadiría sin escribir nada
  -y, --yes                  Sin preguntas: falla si falta el elemento o el nombre

${b("Idioma")}
  Español si el sistema usa cualquier variante de español; inglés en otro caso.
  Para fijarlo: cabinet config set lang es  (o la variable CABINET_LANG=es|en, que tiene prioridad)

${b("Ejemplos")}
  cabinet new api --framework node --arch hexagonal --git
  cabinet new shop -f monorepo -a monorepo-basic --web-framework react --web-arch fsd \\
      --api-framework nestjs --api-arch nest-modular --pm pnpm
  cabinet add feature payments
  cabinet add module billing --app api
  cabinet list --type backend
`,
};
