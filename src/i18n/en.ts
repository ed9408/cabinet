import type { es } from "./es";

const list = (items: string[]) => items.join(", ") || "none";

export const en: typeof es = {
  newProject: "New project",
  tagline: "Scaffold your projects from an architecture",

  nameRequired: "The name is required.",
  nameTooLong: "The name is too long.",
  nameFormat: "Use lowercase letters, numbers, '-', '_' or '.', starting with a letter or number.",
  invalidName: (name, reason) => `Invalid name "${name}": ${reason}`,
  invalidPath: (path) => `Path not allowed in template: "${path}"`,
  compositeNeeds: (fw, key) => `${fw} needs a framework and an architecture for "${key}".`,
  invalidSubFramework: (id, type, key) => `"${id}" is not a valid ${type} framework for apps/${key}.`,
  dirNotEmpty: (dir) => `The directory "${dir}" already exists and is not empty.`,

  layerNote: (arch) => `> Layer of the **${arch}** architecture. See \`ARCHITECTURE.md\` at the app root.`,
  archDocTitle: (arch) => `Architecture: ${arch}`,
  archDocGeneratedWith: "Generated with",
  archDocStructure: "Structure",
  archDocFolder: "Folder",
  archDocResponsibility: "Responsibility",
  archDocImports: "Imports",
  archDocAlias: (alias, srcDir, example) =>
    `Use the \`${alias}\` alias to import from \`${srcDir}/\` without long relative paths:\n\n` +
    `\`\`\`ts\nimport { … } from "${example}";\n\`\`\``,
  archDocAliasExtension: (ext) =>
    `Include the \`${ext}\` extension in imports, also with the alias: Node.js requires it in ES modules (\`NodeNext\`).`,
  archDocNoAlias: (reason) => `This project uses relative paths (\`./\`, \`../\`): ${reason}`,
  readmeIntro: (framework) =>
    `${framework} project generated with **cabinet**. The folder layout is described in\n` +
    `[ARCHITECTURE.md](./ARCHITECTURE.md) and each layer has its own README.`,
  readmeUsage: "Usage",
  serverListening: "Server running at",
  sveltekitAdapterHint: "adapter-auto detects the deployment platform; switch to adapter-node, adapter-static… if you deploy elsewhere (https://svelte.dev/docs/kit/adapters)",
  sveltekitLibIndex: "Shared app code. Import it with the #lib alias (e.g. \"#lib/domain/user.js\").",
  astroAdapterHint: "Node server (also works with Bun). Pages are static except those exporting prerender = false. Other deployments: https://docs.astro.build/en/guides/on-demand-rendering/",
  reactRouterSsrHint: "Server-side rendering (SSR). With ssr: false the app is an SPA, with no server loaders or actions.",
  reactRouterRoutesHint: "File-based routes in app/routes (flat routes convention): _index.tsx is /, api.users.ts is /api/users.",
  angularStyles: "Global application styles.",
  sharedComment: "Types and utilities shared between apps/web and apps/api.",
  httpsHint: "For HTTPS",
  wrapperTypeDoc:
    "Wraps the type of a parameter injected with forwardRef so the `design:paramtypes` metadata\n" +
    "does not reference the class directly. Required for circular dependencies when the code is\n" +
    "transpiled by Bun (`bun src/main.ts`, `bun --watch`, `bun build`) or SWC.",
  wrapperTypeReadme:
    "Types shared across the whole application.\n\n" +
    "`WrapperType<T>` prevents the `Cannot access 'X' before initialization` error in circular dependencies\n" +
    "(`forwardRef`) when Bun or SWC transpile the code directly:\n\n" +
    "```ts\n" +
    "constructor(@Inject(forwardRef(() => BService)) private readonly b: WrapperType<BService>) {}\n" +
    "```\n\n" +
    "With the generated scripts (`nest build` / `nest start`, which compile with `tsc`) it is not required,\n" +
    "but using it keeps the code portable to any transpiler.",

  unknownFramework: (id, valid) => `Unknown framework: "${id}". Available: ${list(valid)}`,
  unknownArch: (id, valid) => `Unknown architecture: "${id}". Available: ${list(valid)}`,
  incompatibleArch: (arch, fw, valid) => `The "${arch}" architecture is not compatible with ${fw}. Compatible: ${list(valid)}`,

  runtimeMissing: (runtime) =>
    `"${runtime}" was not found on this machine; the project will be generated, but you will need to install it to run it.`,
  runtimeHidden: (runtimes) => `Framework-less options hidden because ${runtimes.join(" and ")} was not found in PATH.`,
  notDetected: "not detected",
  pmHidden: (pms) => `Package managers not detected (not offered): ${pms.join(", ")}.`,
  pmNoneDetected: "No package manager detected (bun, npm, pnpm); you can generate the project, but not install dependencies.",
  pmMissing: (pm) =>
    `"${pm}" was not found on this machine; the project will be generated, but you will need it to install dependencies.`,
  pmMissingInstall: (pm) => `Cannot install dependencies with "${pm}": it is not installed on this machine.`,

  execFailed: (cmd, reason) => `Could not run "${cmd}": ${reason}`,
  execExitCode: (cmd, code) => `"${cmd}" exited with code ${code}`,

  cancelled: "Operation cancelled.",
  yes: "Yes",
  no: "No",
  invalidFlagValue: (flag, value, valid) => `Invalid value for --${flag}: "${value}". Options: ${list(valid)}`,
  missingFlag: (flag, valid) => `Missing --${flag}. Options: ${list(valid)}`,
  missingName: "Missing project name: cabinet new <name>",
  askName: "Project name",
  namePlaceholder: "my-project",
  frameworkTypeMismatch: (fw, type, given) => `"${fw}" is a ${type} framework, not ${given}.`,
  askType: "Project type",
  askFramework: "Framework",
  askArch: "Architecture",
  forApp: (path) => `for ${path}`,
  askPm: "Package manager",
  askGit: "Initialize a git repository?",
  askInstall: (pm) => `Install dependencies with ${pm}?`,
  askCommit: "Create the initial commit?",
  commitNeedsGit: "--commit requires initializing git (--git or the git = true preference).",
  commitMessage: (stack) => `chore: initial structure (${stack}) generated with cabinet`,
  committing: "Creating the initial commit",
  commitSkipped: (reason, dir) =>
    `The initial commit was not created (the project was generated): ${reason}\n  To create it manually: cd ${dir} && git add -A && git commit -m "chore: initial structure"`,
  commitNoIdentity:
    'git does not have your name and email configured. Set them with:\n  git config --global user.name "Your Name"\n  git config --global user.email "you@example.com"',
  askCreate: (name) => `Create the project in ./${name}?`,
  dryRunSummary: (files, layers) => `${files} files, ${layers} layers (dry run: nothing was written).`,
  structure: "Structure",
  generating: "Generating structure",
  initGit: "Initializing git",
  installing: (pm) => `Installing dependencies with ${pm}`,
  nextSteps: "Next steps",
  created: (name) => `Project ${name} created. The architecture is documented in ARCHITECTURE.md`,
  createdAt: (dir) => `Project created at ${dir}`,

  invalidType: (type, valid) => `Invalid type "${type}". Options: ${list(valid)}`,
  only: "only",
  cannotList: (what) => `Cannot list "${what}". Use: cabinet list [frameworks|archs]`,

  tplDirectory: "Directory",
  tplNone: "No custom templates. Create one with: cabinet templates init <id>",
  tplInitUsage: "Usage: cabinet templates init <id>  (lowercase letters, numbers and '-')",
  tplExists: (file) => `${file} already exists`,
  tplCreated: (file) => `Template created: ${file}\nEdit it and check it with: cabinet templates validate ${file}`,
  tplValidateUsage: "Usage: cabinet templates validate <file.json>",
  tplValid: (id, name) => `Valid template: ${id} (${name})`,
  tplInvalid: (errors) => `Invalid template:\n  - ${errors.join("\n  - ")}`,
  tplUnknownSub: (sub) => `Unknown subcommand "${sub}". Use: list | path | init <id> | validate <file> | add <git url> | update [name] | remove <name>`,
  tplSkipped: (path, errors) => `Skipped template ${path}:\n  - ${errors.join("\n  - ")}`,
  tplOverrides: (id, source) => `The "${id}" template (${source}) replaces the built-in architecture with the same id.`,
  tplDuplicate: (id, first, second) => `Two templates use the id "${id}": ${second} is used instead of ${first}.`,
  tplRepoBadName: (name) =>
    `Invalid repository name "${name}": use lowercase letters, numbers, '.', '_' or '-' (or pick another with --name).`,
  tplRepoExists: (name) =>
    `There is already a template repository "${name}". Update it with cabinet templates update ${name}, or use --name to install it under another name.`,
  tplRepoNotFound: (name) => `There is no template repository "${name}". See the installed ones with cabinet templates list.`,
  tplRepoNoTemplates: (errors) =>
    `The repository has no valid template (JSON files are looked up in its root and in templates/); it was not installed.${errors.length ? `\n  - ${errors.join("\n  - ")}` : ""}`,
  tplAddUsage: "Usage: cabinet templates add <git url> [--name <name>] [--ref <branch|tag>]",
  tplRemoveUsage: "Usage: cabinet templates remove <name>",
  tplCloning: (url) => `Cloning ${url}…`,
  tplRepoAdded: (name, ids) => `Repository "${name}" added with ${ids.length} template(s): ${ids.join(", ")}`,
  tplRepoUpdated: (name, before, after) =>
    before === after ? `${name}: already up to date (${after})` : `${name}: updated ${before} → ${after}`,
  tplRepoRemoved: (name) => `Repository "${name}" removed.`,
  tplNoRepos: "No template repositories. Add one with: cabinet templates add <git url>",
  tplRepos: "Repositories",
  tplTemplates: "Templates",
  tplAliasRule: 'the alias must end with "/" (e.g. "@/" or "~/")',
  tplPackageJsonRule: "must include a package.json with valid JSON",
  tplFrameworkTag: "framework",
  tplExampleFrameworkName: "My framework",
  tplExampleFrameworkDescription: "The team's base files for TypeScript backend projects.",
  tplJsonError: (reason) => `Could not read the JSON: ${reason}`,
  tplInvalidRegex: (what) => `invalid regular expression (${what})`,
  tplPathRule: "the path cannot be absolute or contain '..'",
  tplElementPathRule: "the element path must include {{name}} (or {{Name}})",
  tplIdRule: "use lowercase letters, numbers and '-'",
  tplUnknownFrameworks: (ids) => `frameworks: unknown (${ids.join(", ")})`,
  tplExampleName: "My architecture",
  tplExampleDescription: "Describe here when to use this architecture.",
  tplExampleCore: "Business logic.",
  tplExampleAdapters: "Integrations with the outside world.",

  configUnknownKey: (key, valid) => `Unknown preference: "${key}". Available: ${list(valid)}`,
  configInvalidValue: (key, value, valid) => `Invalid value for ${key}: "${value}". Options: ${list(valid)}`,
  configCorrupt: (path, reason) => `Ignoring preferences in ${path}: not valid JSON (${reason}).`,
  configFile: "File",
  configDescriptions: {
    pm: "Default package manager",
    git: "Initialize a git repository",
    install: "Install dependencies",
    commit: "Create the initial commit (requires git)",
    lang: "Interface language",
    updates: "Notify about new versions",
    rules: "Generate dependency rules between layers",
    examples: "Include example code for each layer",
    lint: "Default linter and formatter",
    tests: "Add tests",
  },
  configDefaults: {
    pm: "the first one installed (bun → npm → pnpm)",
    git: "asked; with -y, no",
    install: "asked; with -y, no",
    commit: "asked; with -y, no",
    lang: "system language",
    updates: "yes (at most one check per day)",
    rules: "yes",
    examples: "asked (No); with -y, no",
    lint: "asked (None); with -y, none",
    tests: "asked (No); with -y, no",
  },
  configUnsetLabel: "not set",
  configSaved: (key, value) => `Preference saved: ${key} = ${value}`,
  configRemoved: (key) => `Preference removed: ${key} (the default will be used)`,
  configUsage: "Usage: cabinet config [list | get <key> | set <key> <value> | unset <key> | path]",
  configMenu: "Which preference do you want to change?",
  configExit: "Exit",
  configNoPreference: "No preference (default)",
  configAskValue: (key) => `Value for ${key}`,
  configTitle: "Preferences",
  prefPmMissing: (pm, fallback) => `Your preferred package manager ("${pm}") is not installed; "${fallback}" will be used.`,

  doctor: {
    title: "Diagnostics",
    sections: {
      cabinet: "cabinet",
      language: "Language",
      runtimes: "Runtimes",
      pms: "Package managers",
      git: "git",
      prefs: "Preferences",
      templates: "Templates",
    },
    install: {
      homebrew: "installed with Homebrew",
      script: "installed with the install script",
      npm: "installed as an npm package (cabinet-cli)",
      source: "running from source",
    },
    lang: (lang, source) => `${lang === "es" ? "Spanish" : "English"} · ${source}`,
    langSources: {
      env: "CABINET_LANG variable",
      config: "lang preference",
      system: (locale) => `system language (${locale})`,
    },
    missing: (tool) => `${tool}: not detected`,
    noBun: "bun not detected: framework-less `bun` projects will not be offered",
    noNode: "node not detected: framework-less `node` projects will not be offered",
    nodeTooOld: (v) => `node ${v}: framework-less \`node\` projects require Node ≥ 22.18`,
    noPm: "no package manager detected: dependencies cannot be installed",
    prefPmMissing: (pm) => `the pm = ${pm} preference is not installed; another manager will be used`,
    noGit: "git not detected: the repository cannot be initialized",
    identity: (name) => `name and email configured (${name})`,
    noIdentity: "git has no name or email: the initial commit will fail (git config --global user.name / user.email)",
    noPrefs: (path) => `no saved preferences (${path})`,
    prefs: (summary, path) => `${summary} (${path})`,
    templates: (n, dir) => `${n} custom ${n === 1 ? "template" : "templates"} (${dir})`,
    ok: "All good.",
    summary: (warnings) => `${warnings} ${warnings === 1 ? "warning" : "warnings"}.`,
  },

  completionUsage: (shells) =>
    `Usage: cabinet completion <${shells.join("|")}>. Prints the completion script; see the README to install it.`,

  updateAvailable: (current, latest) => `A new version of cabinet is available: ${current} → ${latest}. Update with: cabinet upgrade`,
  upgradeChecking: "Looking for the latest version",
  upgradeOffline: "Could not check the latest published version (offline?).",
  upgradeUpToDate: (v) => `You already have the latest version (${v}).`,
  upgradeAvailable: (current, latest) => `New version available: ${current} → ${latest}`,
  upgradeHow: (how) => `To update: ${how}`,
  upgradeConfirm: (latest) => `Update to version ${latest}?`,
  upgradeRunning: (cmd) => `Running: ${cmd}`,
  upgradeDone: (v) => `cabinet updated to version ${v}.`,
  upgradeDownloading: (asset) => `Downloading ${asset}`,
  upgradeEphemeral: "You are using npx/bunx, which already runs the latest published version: nothing to update.",
  upgradeSource: "You are running cabinet from source: update it with git pull.",
  upgradeUnsupported: (platform) => `There is no published executable for ${platform}; install cabinet with npm: npm install -g cabinet-cli`,
  upgradeDownloadFailed: (url, status) => `Could not download ${url} (HTTP ${status}).`,
  upgradeNoChecksum: (asset) => `The release has no checksum for ${asset}; not updating, for safety.`,
  upgradeChecksumMismatch: (asset) => `The checksum of ${asset} does not match; not updating, for safety.`,
  upgradeNoPermission: (dir) => `No permission to write to ${dir}. Run the command with administrator rights (e.g. sudo cabinet upgrade).`,
  upgradeCommandFailed: (cmd) => `"${cmd}" failed; check the output above.`,

  fromNotFound: (path) => `File not found: ${path}.`,
  fromInvalidJson: (path, reason) => `${path} is not valid JSON: ${reason}`,
  fromInvalid: (path, errors) => `${path} is not a valid cabinet configuration:\n  - ${errors.join("\n  - ")}`,
  fromNewerVersion: (file, current) =>
    `cabinet.json was generated by cabinet ${file} and you have ${current}: it may use options this version does not know (update with cabinet upgrade).`,
  fromUnknownKeys: (keys) => `Ignoring fields this version does not know: ${keys.join(", ")}.`,
  fromMissingTemplates: (ids) =>
    `The project uses custom templates you do not have installed: ${ids.join(", ")}. Copy them to the templates folder (cabinet templates path).`,
  archDocReproduce:
    "The configuration this project was generated with is in `cabinet.json`. To create another one like it:\n\n" +
    "```bash\ncabinet new <name> --from cabinet.json\n```",
  archDocReproduceTitle: "Reproduce this project",

  ruleNoCycles: "There are no circular dependencies between modules (warning, not error).",
  archDocRulesTitle: "Dependency rules",
  archDocRulesIntro: (cmd) =>
    `These rules make the architecture enforced, not just described. They are checked with ` +
    `[dependency-cruiser](https://github.com/sverweij/dependency-cruiser): run \`${cmd}\` (e.g. in CI). ` +
    `Each violation shows the file and the import that breaks it.`,
  archDocRule: "Rule",
  archDocRuleForbids: "What it guarantees",
  archDocRulesEdit: (file) => `To adjust them or add others, edit \`${file}\`.`,
  rulesNone: "The architecture defines no dependency rules; only circular dependencies are checked.",

  askExamples: "Include example code for each layer?",
  archDocExamplesTitle: "Example code",
  archDocExamplesTry: "Try it with the server running:",
  archDocExamplesNote:
    "It is a starting point: data is kept in memory and lost on restart. Replace the repository with your database and delete what you do not need.",

  askLint: "Linter and formatter",
  lintNone: "None",
  lintBiome: "Biome (lint and format in a single tool)",
  lintEslint: "ESLint + Prettier",
  askTests: "Add tests?",
  testPlaceholder: "Starter test: replace it with your own.",
  formatting: "Applying the linter's formatting",
  extrasDocTitle: "Code quality",
  extrasDocLint: (cmd, fmt) => `- \`${cmd}\`: checks the code and its formatting · \`${fmt}\`: applies the formatting.`,
  extrasDocFormatFirst: (fmt) => `  If you install the dependencies yourself, run \`${fmt}\` first.`,
  extrasDocTests: (cmd, runner) => `- \`${cmd}\`: runs the tests (${runner}) in the \`tests/\` folder.`,

  unknownCommand: (cmd) => `Unknown command "${cmd}". Did you mean: cabinet new ${cmd}?`,
  helpHint: "Help: cabinet --help",
  // cabinet add
  addUsage: "Usage: cabinet add <element> <name> [--app web|api] [--dry-run]",
  addNoProject: (file) =>
    `${file} was not found in this folder or any parent. Run cabinet add inside a project generated with cabinet.`,
  addNoElements: (arch) => `The ${arch} architecture has no elements to add with cabinet add.`,
  addAppNotMonorepo: "--app is only used in a monorepo (choose apps/web or apps/api).",
  addUnknownElement: (id, available) =>
    `Unknown element "${id}". Available in this project: ${list(available)}.`,
  addAmbiguous: (id, apps) => `"${id}" exists in several apps (${list(apps)}): pick one with --app ${apps.join("|")}.`,
  addMissingElement: (available) =>
    `Say what to add: cabinet add <element> <name>. Available in this project: ${list(available)}.`,
  addMissingName: (id) => `Give it a name: cabinet add ${id} <name>.`,
  addAskElement: "What do you want to add?",
  addAskName: (id) => `Element name (${id})`,
  addNameFormat: "use lowercase letters, numbers and hyphens, starting with a letter (kebab-case, e.g. user-profile).",
  addNameSegments: (n) => `give ${n} kebab-case parts separated by "/" (e.g. users/delete-user).`,
  addNameMultiWord: (name) =>
    `Vue components need at least two words (Vue style guide, vue/multi-word-component-names rule): e.g. base-${name}.`,
  addNameGlobal: (name) => `"${name}" matches a JavaScript global; use another name (e.g. app-${name.toLowerCase()}).`,
  addCreatedIn: (id, name) => `✔ Added ${id} "${name}"`,
  addDryRunSummary: (files) => `${files} files (dry run: nothing was written).`,
  addNoFilesForFramework: (id, fw) =>
    `"${id}" has no files for ${fw}: add its files by hand or define them in a template (elements).`,
  addExists: (path) => `"${path}" already exists: nothing was changed.`,
  addCreated: (id, name, path) => `✔ Added ${id} "${name}" in ${path}`,
  addNestWillRegister: (cls, file) => `${cls} will be registered in ${file}.`,
  addNestRegistered: (cls, file) => `${cls} registered in ${file}.`,
  addNestManual: (cls, file, importLine) =>
    `Could not register ${cls} in ${file} automatically. Add it by hand:\n  ${importLine}\n  @Module({ imports: [${cls}] })`,
  addNext: (commands) => `Next step:\n  ${commands.join("\n  ")}`,
  archDocAddName: "<name>",
  archDocAddNameNested: "<area>/<name>",
  archDocAddCommand: "Command",
  archDocAddWhat: "What it adds",
  archDocAddTitle: "Adding elements",
  archDocAdd: "To add new elements with this architecture's structure, run from the project:",

  help: (b) => `
${b("Usage")}
  cabinet                         Interactive wizard
  cabinet new [name] [options]    Create a project (asks for anything missing)
  cabinet add [element] [name]    Add a feature, module, context… to the current project
                                  with its architecture's structure (reads its cabinet.json)
  cabinet list [frameworks|archs] Show frameworks and compatible architectures
  cabinet templates [list|path|init <id>|validate <file>]
                                  Manage custom architecture templates
                                  (init <id> --kind framework: framework template)
  cabinet templates add <git url> [--name <name>] [--ref <branch|tag>]
                                  Install the templates of a git repository (your team's)
  cabinet templates update [name] | remove <name>
                                  Update or remove template repositories
  cabinet doctor                  Environment diagnostics (useful when reporting an issue)
  cabinet completion <shell>      Completion script: bash, zsh, fish, powershell
  cabinet upgrade [--check]       Update cabinet to the latest version (--check: only check)
  cabinet config [list|get|set|unset|path]
                                  Preferences: pm, git, install, commit, lang, updates, rules, examples, lint, tests (no arguments: interactive editor)

${b("Options for new")}
  -t, --type <type>          frontend | backend | fullstack
  -f, --framework <id>       Framework (see: cabinet list). bun / node = backend without a framework
  -a, --arch <id>            Architecture compatible with the framework
      --web-framework <id>   Monorepo: framework for apps/web
      --web-arch <id>        Monorepo: architecture for apps/web
      --api-framework <id>   Monorepo: framework for apps/api
      --api-arch <id>        Monorepo: architecture for apps/api
      --pm <manager>         bun | npm | pnpm (default: the first one installed)
      --git / --no-git       Initialize (or not) a git repository
      --commit / --no-commit Create (or not) the initial commit (requires git)
      --install / --no-install
                             Install (or not) dependencies
      --lint <linter>        biome | eslint (ESLint + Prettier) | none (default: none)
      --tests / --no-tests   Add (or not) tests with each ecosystem's runner (default: no)
      --with-examples / --no-examples
                             Include (or not) example code for each layer (default: no)
      --rules / --no-rules   Generate (or not) the dependency rules between layers (default: yes)
      --from <file>          Reuse the choices from a cabinet.json (flags take precedence)
      --dry-run              Show the structure without writing anything
  -y, --yes                  No questions: fails if a required option is missing

${b("Options for add")}
      --app <web|api>        Monorepo: app to add to (default: the one of the current folder)
      --dry-run              Show what would be added without writing anything
  -y, --yes                  No prompts: fail if the element or the name is missing

${b("Language")}
  Spanish if the system uses any Spanish locale; English otherwise.
  To set it: cabinet config set lang en  (or the CABINET_LANG=es|en variable, which takes precedence)

${b("Examples")}
  cabinet new api --framework node --arch hexagonal --git
  cabinet new shop -f monorepo -a monorepo-basic --web-framework react --web-arch fsd \\
      --api-framework nestjs --api-arch nest-modular --pm pnpm
  cabinet add feature payments
  cabinet add module billing --app api
  cabinet list --type backend
`,
};
