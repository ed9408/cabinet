import type { Architecture } from "../../core/types";

export const layered: Architecture = {
  id: "layered",
  name: { es: "Capas / MVC", en: "Layered / MVC" },
  description: {
    es:
      "Arquitectura en capas clásica: rutas → controladores → servicios → repositorios → modelos. " +
      "Sencilla y conocida; adecuada para APIs CRUD y equipos que empiezan.",
    en:
      "Classic layered architecture: routes → controllers → services → repositories → models. " +
      "Simple and well known; a good fit for CRUD APIs and teams getting started.",
  },
  appliesTo: ["backend"],
  tree: [
    {
      path: "routes",
      description: {
        es: "Definición de rutas HTTP y asignación a controladores.",
        en: "HTTP route definitions mapped to controllers.",
      },
    },
    {
      path: "controllers",
      description: {
        es: "Reciben la petición, validan la entrada y delegan en servicios. Sin lógica de negocio.",
        en: "Receive the request, validate input and delegate to services. No business logic.",
      },
    },
    {
      path: "services",
      description: {
        es: "Lógica de negocio. Orquestan repositorios y otras dependencias.",
        en: "Business logic. Orchestrate repositories and other dependencies.",
      },
    },
    {
      path: "repositories",
      description: {
        es: "Acceso a datos (base de datos, APIs externas). Aíslan la persistencia del resto.",
        en: "Data access (database, external APIs). Isolate persistence from the rest.",
      },
    },
    {
      path: "models",
      description: {
        es: "Modelos/esquemas de datos y tipos del dominio.",
        en: "Data models/schemas and domain types.",
      },
    },
    {
      path: "middlewares",
      description: {
        es: "Autenticación, logging, manejo de errores y otros interceptores HTTP.",
        en: "Authentication, logging, error handling and other HTTP interceptors.",
      },
    },
    {
      path: "config",
      description: {
        es: "Configuración y variables de entorno tipadas.",
        en: "Configuration and typed environment variables.",
      },
    },
    { path: "utils", description: { es: "Funciones auxiliares genéricas.", en: "Generic helper functions." } },
  ],
};

export const cleanBackend: Architecture = {
  id: "clean",
  name: "Clean Architecture",
  description: {
    es:
      "Capas concéntricas (dominio → aplicación → infraestructura / interfaces). El dominio no depende de nada; " +
      "los frameworks y la base de datos son detalles intercambiables en la capa externa.",
    en:
      "Concentric layers (domain → application → infrastructure / interfaces). The domain depends on nothing; " +
      "frameworks and the database are replaceable details in the outer layer.",
  },
  appliesTo: ["backend"],
  tree: [
    {
      path: "domain/entities",
      description: {
        es: "Entidades y reglas de negocio puras, sin dependencias externas.",
        en: "Pure entities and business rules, with no external dependencies.",
      },
    },
    {
      path: "domain/repositories",
      description: {
        es: "Interfaces de repositorios que la infraestructura implementa.",
        en: "Repository interfaces implemented by the infrastructure.",
      },
    },
    { path: "domain/errors", description: { es: "Errores propios del dominio.", en: "Domain-specific errors." } },
    {
      path: "application/use-cases",
      description: {
        es: "Casos de uso: una clase/función por acción del sistema.",
        en: "Use cases: one class/function per system action.",
      },
    },
    {
      path: "application/dto",
      description: {
        es: "Objetos de entrada/salida de los casos de uso.",
        en: "Input/output objects of the use cases.",
      },
    },
    {
      path: "infrastructure/database",
      description: {
        es: "Conexión a la base de datos, migraciones y esquemas del ORM.",
        en: "Database connection, migrations and ORM schemas.",
      },
    },
    {
      path: "infrastructure/repositories",
      description: {
        es: "Implementaciones concretas de los repositorios del dominio.",
        en: "Concrete implementations of the domain repositories.",
      },
    },
    {
      path: "infrastructure/services",
      description: {
        es: "Adaptadores a servicios externos (correo, colas, almacenamiento).",
        en: "Adapters to external services (email, queues, storage).",
      },
    },
    {
      path: "interfaces/http/controllers",
      description: {
        es: "Controladores HTTP: traducen peticiones a casos de uso.",
        en: "HTTP controllers: translate requests into use cases.",
      },
    },
    {
      path: "interfaces/http/routes",
      description: { es: "Rutas y middlewares HTTP.", en: "HTTP routes and middlewares." },
    },
    {
      path: "config",
      description: {
        es: "Configuración y composición de dependencias (composition root).",
        en: "Configuration and dependency wiring (composition root).",
      },
    },
  ],
};

export const hexagonal: Architecture = {
  id: "hexagonal",
  name: "Hexagonal (Ports & Adapters)",
  description: {
    es:
      "El núcleo de la aplicación se comunica con el exterior a través de puertos (interfaces). " +
      "Los adaptadores de entrada (HTTP, CLI, colas) y de salida (BD, APIs) implementan esos puertos.",
    en:
      "The application core talks to the outside world through ports (interfaces). " +
      "Driving adapters (HTTP, CLI, queues) and driven adapters (DB, APIs) implement those ports.",
  },
  appliesTo: ["backend"],
  tree: [
    {
      path: "domain/model",
      description: {
        es: "Entidades, value objects y reglas de negocio.",
        en: "Entities, value objects and business rules.",
      },
    },
    {
      path: "domain/services",
      description: {
        es: "Servicios de dominio con lógica que no pertenece a una sola entidad.",
        en: "Domain services with logic that does not belong to a single entity.",
      },
    },
    {
      path: "application/ports/in",
      description: {
        es: "Puertos de entrada: interfaces de los casos de uso que ofrece la aplicación.",
        en: "Inbound ports: interfaces of the use cases the application offers.",
      },
    },
    {
      path: "application/ports/out",
      description: {
        es: "Puertos de salida: interfaces que la aplicación necesita (persistencia, mensajería).",
        en: "Outbound ports: interfaces the application needs (persistence, messaging).",
      },
    },
    {
      path: "application/services",
      description: {
        es: "Implementación de los casos de uso (puertos de entrada).",
        en: "Use case implementations (inbound ports).",
      },
    },
    {
      path: "adapters/in/http",
      description: {
        es: "Adaptador de entrada HTTP: controladores y rutas.",
        en: "Inbound HTTP adapter: controllers and routes.",
      },
    },
    {
      path: "adapters/out/persistence",
      description: {
        es: "Adaptador de salida: implementación de repositorios sobre la base de datos.",
        en: "Outbound adapter: repository implementations over the database.",
      },
    },
    {
      path: "adapters/out/external",
      description: {
        es: "Adaptadores de salida hacia APIs y servicios de terceros.",
        en: "Outbound adapters to third-party APIs and services.",
      },
    },
    {
      path: "config",
      description: {
        es: "Composición: conecta adaptadores con puertos y arranca la aplicación.",
        en: "Composition: wires adapters to ports and starts the application.",
      },
    },
  ],
};

export const ddd: Architecture = {
  id: "ddd",
  name: "Domain-Driven Design",
  description: {
    es:
      "Divide el sistema en bounded contexts. Cada contexto tiene sus capas de dominio, aplicación, " +
      "infraestructura y presentación; lo transversal vive en `shared`.",
    en:
      "Splits the system into bounded contexts. Each context has its own domain, application, " +
      "infrastructure and presentation layers; cross-cutting code lives in `shared`.",
  },
  appliesTo: ["backend"],
  tree: [
    {
      path: "contexts",
      description: {
        es: "Un directorio por bounded context. Duplica `users` como plantilla para cada contexto.",
        en: "One directory per bounded context. Copy `users` as a template for each context.",
      },
    },
    {
      path: "contexts/users/domain/aggregates",
      description: {
        es: "Agregados y su raíz: garantizan las invariantes del contexto.",
        en: "Aggregates and their root: enforce the context's invariants.",
      },
    },
    {
      path: "contexts/users/domain/value-objects",
      description: {
        es: "Value objects inmutables (email, id, dinero).",
        en: "Immutable value objects (email, id, money).",
      },
    },
    {
      path: "contexts/users/domain/events",
      description: {
        es: "Eventos de dominio emitidos por los agregados.",
        en: "Domain events raised by the aggregates.",
      },
    },
    {
      path: "contexts/users/domain/repositories",
      description: { es: "Interfaces de repositorio por agregado.", en: "Repository interfaces per aggregate." },
    },
    {
      path: "contexts/users/application/commands",
      description: {
        es: "Comandos y sus handlers (operaciones que cambian estado).",
        en: "Commands and their handlers (state-changing operations).",
      },
    },
    {
      path: "contexts/users/application/queries",
      description: { es: "Consultas y sus handlers (lectura).", en: "Queries and their handlers (reads)." },
    },
    {
      path: "contexts/users/infrastructure/persistence",
      description: {
        es: "Implementación de repositorios y mapeo a la base de datos.",
        en: "Repository implementations and database mapping.",
      },
    },
    {
      path: "contexts/users/presentation/http",
      description: { es: "Controladores HTTP del contexto.", en: "HTTP controllers of the context." },
    },
    {
      path: "shared/domain",
      description: {
        es: "Clases base (Entity, AggregateRoot, ValueObject, DomainEvent).",
        en: "Base classes (Entity, AggregateRoot, ValueObject, DomainEvent).",
      },
    },
    {
      path: "shared/infrastructure",
      description: {
        es: "Bus de eventos, logger, conexión a BD y otras piezas transversales.",
        en: "Event bus, logger, DB connection and other cross-cutting pieces.",
      },
    },
  ],
};

export const verticalSlice: Architecture = {
  id: "vertical-slice",
  name: "Vertical Slice",
  description: {
    es:
      "Cada caso de uso es un slice vertical autocontenido (endpoint, validación, lógica y acceso a datos). " +
      "Minimiza el acoplamiento entre features y evita capas genéricas innecesarias.",
    en:
      "Each use case is a self-contained vertical slice (endpoint, validation, logic and data access). " +
      "Minimizes coupling between features and avoids unnecessary generic layers.",
  },
  appliesTo: ["backend"],
  tree: [
    {
      path: "features",
      description: { es: "Agrupación por recurso o área de negocio.", en: "Grouping by resource or business area." },
    },
    {
      path: "features/users/create-user",
      description: {
        es: "Slice de ejemplo: endpoint, validación, handler y persistencia de 'crear usuario'.",
        en: "Example slice: endpoint, validation, handler and persistence for 'create user'.",
      },
    },
    {
      path: "features/users/get-user",
      description: { es: "Slice de ejemplo: consulta de un usuario.", en: "Example slice: fetch a user." },
    },
    {
      path: "shared/database",
      description: {
        es: "Conexión a la base de datos compartida por los slices.",
        en: "Database connection shared by the slices.",
      },
    },
    {
      path: "shared/middleware",
      description: {
        es: "Middlewares transversales (auth, errores, logging).",
        en: "Cross-cutting middlewares (auth, errors, logging).",
      },
    },
    {
      path: "config",
      description: { es: "Configuración y variables de entorno.", en: "Configuration and environment variables." },
    },
  ],
};

export const nestModular: Architecture = {
  id: "nest-modular",
  name: { es: "Monolito modular (NestJS)", en: "Modular monolith (NestJS)" },
  description: {
    es:
      "Estructura idiomática de NestJS: un módulo por dominio con sus controladores, servicios, DTOs y entidades, " +
      "más una carpeta `common` para guards, pipes, filtros e interceptores.",
    en:
      "Idiomatic NestJS layout: one module per domain with its controllers, services, DTOs and entities, " +
      "plus a `common` folder for guards, pipes, filters and interceptors.",
  },
  appliesTo: ["backend"],
  frameworks: ["nestjs"],
  tree: [
    {
      path: "modules",
      description: { es: "Un módulo de Nest por dominio de negocio.", en: "One Nest module per business domain." },
    },
    {
      path: "modules/users",
      description: {
        es: "Módulo de ejemplo: users.module.ts, users.controller.ts, users.service.ts.",
        en: "Example module: users.module.ts, users.controller.ts, users.service.ts.",
      },
    },
    {
      path: "modules/users/dto",
      description: {
        es: "DTOs de entrada/salida con validación (class-validator).",
        en: "Input/output DTOs with validation (class-validator).",
      },
    },
    {
      path: "modules/users/entities",
      description: { es: "Entidades persistidas del módulo.", en: "Persisted entities of the module." },
    },
    {
      path: "common/guards",
      description: { es: "Guards de autenticación y autorización.", en: "Authentication and authorization guards." },
    },
    {
      path: "common/interceptors",
      description: {
        es: "Interceptores (logging, transformación de respuestas).",
        en: "Interceptors (logging, response transformation).",
      },
    },
    {
      path: "common/pipes",
      description: { es: "Pipes de validación y transformación.", en: "Validation and transformation pipes." },
    },
    { path: "common/filters", description: { es: "Filtros de excepciones.", en: "Exception filters." } },
    { path: "common/decorators", description: { es: "Decoradores personalizados.", en: "Custom decorators." } },
    {
      path: "config",
      description: {
        es: "Módulo de configuración y validación de variables de entorno.",
        en: "Configuration module and environment variable validation.",
      },
    },
    {
      path: "database",
      description: {
        es: "Módulo de base de datos, migraciones y seeds.",
        en: "Database module, migrations and seeds.",
      },
    },
  ],
};

export const backendArchitectures = [layered, cleanBackend, hexagonal, ddd, verticalSlice, nestModular];
