import { dedent } from "../core/render";
import type { ExampleSpec, FileEntry } from "../core/types";

/**
 * Código de ejemplo por arquitectura (`--with-examples`): el mismo caso, "usuarios", resuelto según
 * las capas de cada una. Reglas para escribirlo (lo comprueban los tests):
 * - Imports entre capas como "@/ruta" (relativa a srcDir, sin extensión): el generador los adapta.
 * - `import type` para los tipos (verbatimModuleSyntax) y solo sintaxis "borrable" (Node sin
 *   framework ejecuta TypeScript sin compilar): nada de enum ni de parámetros-propiedad.
 * - Debe cumplir las reglas de dependencias de su arquitectura (src/catalog/rules.ts).
 * - Backend: la fachada exporta `getUser(id)` y `createUser(input)`; el adaptador HTTP lo pone el framework.
 */
const f = (path: string, content: string): FileEntry => ({ path, content: dedent(content) });

const EMAIL_RE = String.raw`/^[^\s@]+@[^\s@]+\.[^\s@]+$/`;

// ── Backend ──────────────────────────────────────────────────────────────────

const layered: ExampleSpec = {
  description: {
    es: "El controlador recibe la petición y llama al servicio (`services/user.service.ts`), que valida con el modelo y guarda con el repositorio en memoria.",
    en: "The controller receives the request and calls the service (`services/user.service.ts`), which validates with the model and saves with the in-memory repository.",
  },
  http: { facade: "services/user.service", adapter: "controllers/users.controller" },
  files: [
    f("models/user.ts", `
      export interface User {
        id: string;
        name: string;
        email: string;
      }

      export interface CreateUserInput {
        name: string;
        email: string;
      }

      export function validateUser(input: CreateUserInput): void {
        if (!input?.name?.trim()) throw new Error("name is required");
        if (!${EMAIL_RE}.test(input?.email ?? "")) throw new Error("invalid email");
      }
    `),
    f("repositories/user.repository.ts", `
      import type { User } from "@/models/user";

      const users = new Map<string, User>();

      export const userRepository = {
        async findById(id: string): Promise<User | undefined> {
          return users.get(id);
        },
        async save(user: User): Promise<User> {
          users.set(user.id, user);
          return user;
        },
      };
    `),
    f("services/user.service.ts", `
      import { validateUser, type CreateUserInput, type User } from "@/models/user";
      import { userRepository } from "@/repositories/user.repository";

      export async function getUser(id: string): Promise<User | undefined> {
        return userRepository.findById(id);
      }

      export async function createUser(input: CreateUserInput): Promise<User> {
        validateUser(input);
        return userRepository.save({ id: crypto.randomUUID(), name: input.name.trim(), email: input.email });
      }
    `),
  ],
};

/** Entidad User con validación (compartida por Clean y Hexagonal; cambia la carpeta del error). */
const userEntity = (errorImport: string) => `
  import { InvalidUserError } from "${errorImport}";

  export interface UserProps {
    id: string;
    name: string;
    email: string;
  }

  export class User {
    readonly id: string;
    readonly name: string;
    readonly email: string;

    private constructor(props: UserProps) {
      this.id = props.id;
      this.name = props.name;
      this.email = props.email;
    }

    static create(props: UserProps): User {
      if (!props.name?.trim()) throw new InvalidUserError("name is required");
      if (!${EMAIL_RE}.test(props.email ?? "")) throw new InvalidUserError("invalid email");
      return new User({ ...props, name: props.name.trim() });
    }

    toJSON(): UserProps {
      return { id: this.id, name: this.name, email: this.email };
    }
  }
`;

const invalidUserError = `
  export class InvalidUserError extends Error {
    override name = "InvalidUserError";
  }
`;

const clean: ExampleSpec = {
  description: {
    es: "El controlador HTTP usa los casos de uso que crea `config/container.ts` (composition root). Los casos de uso dependen de la interfaz `UserRepository` del dominio; su implementación en memoria está en la infraestructura.",
    en: "The HTTP controller uses the use cases created by `config/container.ts` (composition root). Use cases depend on the domain's `UserRepository` interface; its in-memory implementation lives in the infrastructure.",
  },
  http: { facade: "config/container", adapter: "interfaces/http/controllers/users.controller" },
  files: [
    f("domain/errors/invalid-user-error.ts", invalidUserError),
    f("domain/entities/user.ts", userEntity("@/domain/errors/invalid-user-error")),
    f("domain/repositories/user-repository.ts", `
      import type { User } from "@/domain/entities/user";

      export interface UserRepository {
        findById(id: string): Promise<User | undefined>;
        save(user: User): Promise<void>;
      }
    `),
    f("application/dto/create-user.dto.ts", `
      export interface CreateUserDto {
        name: string;
        email: string;
      }
    `),
    f("application/use-cases/get-user.ts", `
      import type { User } from "@/domain/entities/user";
      import type { UserRepository } from "@/domain/repositories/user-repository";

      export class GetUser {
        private readonly users: UserRepository;

        constructor(users: UserRepository) {
          this.users = users;
        }

        execute(id: string): Promise<User | undefined> {
          return this.users.findById(id);
        }
      }
    `),
    f("application/use-cases/create-user.ts", `
      import { User } from "@/domain/entities/user";
      import type { UserRepository } from "@/domain/repositories/user-repository";
      import type { CreateUserDto } from "@/application/dto/create-user.dto";

      export class CreateUser {
        private readonly users: UserRepository;

        constructor(users: UserRepository) {
          this.users = users;
        }

        async execute(dto: CreateUserDto): Promise<User> {
          const user = User.create({ id: crypto.randomUUID(), name: dto.name, email: dto.email });
          await this.users.save(user);
          return user;
        }
      }
    `),
    f("infrastructure/repositories/in-memory-user-repository.ts", `
      import type { User } from "@/domain/entities/user";
      import type { UserRepository } from "@/domain/repositories/user-repository";

      export class InMemoryUserRepository implements UserRepository {
        private readonly users = new Map<string, User>();

        async findById(id: string): Promise<User | undefined> {
          return this.users.get(id);
        }

        async save(user: User): Promise<void> {
          this.users.set(user.id, user);
        }
      }
    `),
    f("config/container.ts", `
      import { CreateUser } from "@/application/use-cases/create-user";
      import { GetUser } from "@/application/use-cases/get-user";
      import type { CreateUserDto } from "@/application/dto/create-user.dto";
      import { InMemoryUserRepository } from "@/infrastructure/repositories/in-memory-user-repository";

      // Composition root: the only place that knows the concrete implementations.
      const users = new InMemoryUserRepository();
      const getUserUseCase = new GetUser(users);
      const createUserUseCase = new CreateUser(users);

      export const getUser = (id: string) => getUserUseCase.execute(id);
      export const createUser = (input: CreateUserDto) => createUserUseCase.execute(input);
    `),
  ],
};

const hexagonal: ExampleSpec = {
  description: {
    es: "El adaptador HTTP (entrada) llama a los puertos de entrada que implementa `UserService`. El servicio guarda a través del puerto de salida `UserRepository`, implementado por el adaptador de persistencia en memoria. `config/container.ts` conecta adaptadores y puertos.",
    en: "The HTTP (driving) adapter calls the inbound ports implemented by `UserService`. The service saves through the `UserRepository` outbound port, implemented by the in-memory persistence adapter. `config/container.ts` wires adapters and ports.",
  },
  http: { facade: "config/container", adapter: "adapters/in/http/users.http" },
  files: [
    f("domain/model/invalid-user-error.ts", invalidUserError),
    f("domain/model/user.ts", userEntity("@/domain/model/invalid-user-error")),
    f("application/ports/in/user-use-cases.ts", `
      import type { User } from "@/domain/model/user";

      export interface CreateUserCommand {
        name: string;
        email: string;
      }

      export interface GetUserUseCase {
        getUser(id: string): Promise<User | undefined>;
      }

      export interface CreateUserUseCase {
        createUser(command: CreateUserCommand): Promise<User>;
      }
    `),
    f("application/ports/out/user-repository.ts", `
      import type { User } from "@/domain/model/user";

      export interface UserRepository {
        findById(id: string): Promise<User | undefined>;
        save(user: User): Promise<void>;
      }
    `),
    f("application/services/user-service.ts", `
      import { User } from "@/domain/model/user";
      import type { CreateUserCommand, CreateUserUseCase, GetUserUseCase } from "@/application/ports/in/user-use-cases";
      import type { UserRepository } from "@/application/ports/out/user-repository";

      export class UserService implements GetUserUseCase, CreateUserUseCase {
        private readonly users: UserRepository;

        constructor(users: UserRepository) {
          this.users = users;
        }

        getUser(id: string): Promise<User | undefined> {
          return this.users.findById(id);
        }

        async createUser(command: CreateUserCommand): Promise<User> {
          const user = User.create({ id: crypto.randomUUID(), name: command.name, email: command.email });
          await this.users.save(user);
          return user;
        }
      }
    `),
    f("adapters/out/persistence/in-memory-user-repository.ts", `
      import type { User } from "@/domain/model/user";
      import type { UserRepository } from "@/application/ports/out/user-repository";

      export class InMemoryUserRepository implements UserRepository {
        private readonly users = new Map<string, User>();

        async findById(id: string): Promise<User | undefined> {
          return this.users.get(id);
        }

        async save(user: User): Promise<void> {
          this.users.set(user.id, user);
        }
      }
    `),
    f("config/container.ts", `
      import { UserService } from "@/application/services/user-service";
      import type { CreateUserCommand } from "@/application/ports/in/user-use-cases";
      import { InMemoryUserRepository } from "@/adapters/out/persistence/in-memory-user-repository";

      // Wires the outbound adapter to the application service (the inbound ports).
      const service = new UserService(new InMemoryUserRepository());

      export const getUser = (id: string) => service.getUser(id);
      export const createUser = (command: CreateUserCommand) => service.createUser(command);
    `),
  ],
};

const ddd: ExampleSpec = {
  description: {
    es: "El contexto `users` tiene un agregado `User` con el value object `Email`, que registra el evento `UserCreated`. Los handlers de comandos y consultas (aplicación) usan el repositorio del dominio; `contexts/users/index.ts` los conecta con la persistencia en memoria y es lo único que usa la capa HTTP.",
    en: "The `users` context has a `User` aggregate with the `Email` value object, which records the `UserCreated` event. Command and query handlers (application) use the domain repository; `contexts/users/index.ts` wires them to the in-memory persistence and is all the HTTP layer uses.",
  },
  http: { facade: "contexts/users/index", adapter: "contexts/users/presentation/http/users.http" },
  files: [
    f("shared/domain/domain-event.ts", `
      export interface DomainEvent {
        readonly name: string;
        readonly occurredAt: Date;
      }
    `),
    f("shared/domain/aggregate-root.ts", `
      import type { DomainEvent } from "@/shared/domain/domain-event";

      export abstract class AggregateRoot {
        private events: DomainEvent[] = [];

        protected record(event: DomainEvent): void {
          this.events.push(event);
        }

        pullEvents(): DomainEvent[] {
          const events = this.events;
          this.events = [];
          return events;
        }
      }
    `),
    f("contexts/users/domain/value-objects/email.ts", `
      export class Email {
        readonly value: string;

        private constructor(value: string) {
          this.value = value;
        }

        static of(value: string): Email {
          if (!${EMAIL_RE}.test(value ?? "")) throw new Error("invalid email");
          return new Email(value.toLowerCase());
        }
      }
    `),
    f("contexts/users/domain/events/user-created.ts", `
      import type { DomainEvent } from "@/shared/domain/domain-event";

      export class UserCreated implements DomainEvent {
        readonly name = "users.user-created";
        readonly occurredAt = new Date();
        readonly userId: string;

        constructor(userId: string) {
          this.userId = userId;
        }
      }
    `),
    f("contexts/users/domain/aggregates/user.ts", `
      import { AggregateRoot } from "@/shared/domain/aggregate-root";
      import { UserCreated } from "@/contexts/users/domain/events/user-created";
      import { Email } from "@/contexts/users/domain/value-objects/email";

      export class User extends AggregateRoot {
        readonly id: string;
        readonly name: string;
        readonly email: Email;

        private constructor(id: string, name: string, email: Email) {
          super();
          this.id = id;
          this.name = name;
          this.email = email;
        }

        static create(id: string, name: string, email: string): User {
          if (!name?.trim()) throw new Error("name is required");
          const user = new User(id, name.trim(), Email.of(email));
          user.record(new UserCreated(id));
          return user;
        }

        toJSON() {
          return { id: this.id, name: this.name, email: this.email.value };
        }
      }
    `),
    f("contexts/users/domain/repositories/user-repository.ts", `
      import type { User } from "@/contexts/users/domain/aggregates/user";

      export interface UserRepository {
        findById(id: string): Promise<User | undefined>;
        save(user: User): Promise<void>;
      }
    `),
    f("contexts/users/application/commands/create-user.ts", `
      import { User } from "@/contexts/users/domain/aggregates/user";
      import type { UserRepository } from "@/contexts/users/domain/repositories/user-repository";

      export interface CreateUserCommand {
        name: string;
        email: string;
      }

      export class CreateUserHandler {
        private readonly users: UserRepository;

        constructor(users: UserRepository) {
          this.users = users;
        }

        async handle(command: CreateUserCommand): Promise<User> {
          const user = User.create(crypto.randomUUID(), command.name, command.email);
          await this.users.save(user);
          // Domain events (user.pullEvents()) would be published here.
          return user;
        }
      }
    `),
    f("contexts/users/application/queries/get-user.ts", `
      import type { User } from "@/contexts/users/domain/aggregates/user";
      import type { UserRepository } from "@/contexts/users/domain/repositories/user-repository";

      export class GetUserHandler {
        private readonly users: UserRepository;

        constructor(users: UserRepository) {
          this.users = users;
        }

        handle(id: string): Promise<User | undefined> {
          return this.users.findById(id);
        }
      }
    `),
    f("contexts/users/infrastructure/persistence/in-memory-user-repository.ts", `
      import type { User } from "@/contexts/users/domain/aggregates/user";
      import type { UserRepository } from "@/contexts/users/domain/repositories/user-repository";

      export class InMemoryUserRepository implements UserRepository {
        private readonly users = new Map<string, User>();

        async findById(id: string): Promise<User | undefined> {
          return this.users.get(id);
        }

        async save(user: User): Promise<void> {
          this.users.set(user.id, user);
        }
      }
    `),
    f("contexts/users/index.ts", `
      import { CreateUserHandler, type CreateUserCommand } from "@/contexts/users/application/commands/create-user";
      import { GetUserHandler } from "@/contexts/users/application/queries/get-user";
      import { InMemoryUserRepository } from "@/contexts/users/infrastructure/persistence/in-memory-user-repository";

      // Public API of the "users" bounded context.
      const users = new InMemoryUserRepository();
      const getUserHandler = new GetUserHandler(users);
      const createUserHandler = new CreateUserHandler(users);

      export const getUser = (id: string) => getUserHandler.handle(id);
      export const createUser = (command: CreateUserCommand) => createUserHandler.handle(command);
    `),
  ],
};

const verticalSlice: ExampleSpec = {
  description: {
    es: "Cada caso de uso es un slice autocontenido: `features/users/create-user` (validación y guardado) y `features/users/get-user`. Solo comparten la tabla en memoria de `shared/database`. `features/users/users.http.ts` expone ambos slices por HTTP.",
    en: "Each use case is a self-contained slice: `features/users/create-user` (validation and saving) and `features/users/get-user`. They only share the in-memory table in `shared/database`. `features/users/users.http.ts` exposes both slices over HTTP.",
  },
  http: { facade: "features/users/index", adapter: "features/users/users.http" },
  files: [
    f("shared/database/users-table.ts", `
      export interface UserRecord {
        id: string;
        name: string;
        email: string;
      }

      export const usersTable = new Map<string, UserRecord>();
    `),
    f("features/users/create-user/create-user.ts", `
      import { usersTable, type UserRecord } from "@/shared/database/users-table";

      export interface CreateUserRequest {
        name: string;
        email: string;
      }

      export async function createUser(request: CreateUserRequest): Promise<UserRecord> {
        if (!request?.name?.trim()) throw new Error("name is required");
        if (!${EMAIL_RE}.test(request?.email ?? "")) throw new Error("invalid email");
        const user = { id: crypto.randomUUID(), name: request.name.trim(), email: request.email };
        usersTable.set(user.id, user);
        return user;
      }
    `),
    f("features/users/get-user/get-user.ts", `
      import { usersTable, type UserRecord } from "@/shared/database/users-table";

      export async function getUser(id: string): Promise<UserRecord | undefined> {
        return usersTable.get(id);
      }
    `),
    f("features/users/index.ts", `
      export { createUser } from "@/features/users/create-user/create-user";
      export { getUser } from "@/features/users/get-user/get-user";
    `),
  ],
};

const nestModular: ExampleSpec = {
  test: { kind: "nest-service", module: "modules/users/users.service" },
  description: {
    es: "El módulo `UsersModule` agrupa el controlador (`GET /users/:id`, `POST /users`), el servicio inyectable y el DTO del módulo `users`. `AppModule` lo importa.",
    en: "`UsersModule` groups the controller (`GET /users/:id`, `POST /users`), the injectable service and the DTO of the `users` module. `AppModule` imports it.",
  },
  http: { facade: "modules/users/users.service", adapter: "modules/users/users.module", nestModule: "UsersModule" },
  files: [
    f("modules/users/entities/user.entity.ts", `
      export class User {
        id!: string;
        name!: string;
        email!: string;
      }
    `),
    f("modules/users/dto/create-user.dto.ts", `
      export class CreateUserDto {
        name!: string;
        email!: string;
      }
    `),
    f("modules/users/users.service.ts", `
      import { BadRequestException, Injectable } from "@nestjs/common";
      import type { CreateUserDto } from "@/modules/users/dto/create-user.dto";
      import type { User } from "@/modules/users/entities/user.entity";

      @Injectable()
      export class UsersService {
        private readonly users = new Map<string, User>();

        findOne(id: string): User | undefined {
          return this.users.get(id);
        }

        create(dto: CreateUserDto): User {
          if (!dto?.name?.trim()) throw new BadRequestException("name is required");
          if (!${EMAIL_RE}.test(dto?.email ?? "")) throw new BadRequestException("invalid email");
          const user = { id: crypto.randomUUID(), name: dto.name.trim(), email: dto.email };
          this.users.set(user.id, user);
          return user;
        }
      }
    `),
    f("modules/users/users.controller.ts", `
      import { Body, Controller, Get, NotFoundException, Param, Post } from "@nestjs/common";
      import { CreateUserDto } from "@/modules/users/dto/create-user.dto";
      import { UsersService } from "@/modules/users/users.service";

      @Controller("users")
      export class UsersController {
        constructor(private readonly users: UsersService) {}

        @Get(":id")
        findOne(@Param("id") id: string) {
          const user = this.users.findOne(id);
          if (!user) throw new NotFoundException();
          return user;
        }

        @Post()
        create(@Body() dto: CreateUserDto) {
          return this.users.create(dto);
        }
      }
    `),
    f("modules/users/users.module.ts", `
      import { Module } from "@nestjs/common";
      import { UsersController } from "@/modules/users/users.controller";
      import { UsersService } from "@/modules/users/users.service";

      @Module({ controllers: [UsersController], providers: [UsersService] })
      export class UsersModule {}
    `),
  ],
};

// ── Frontend (lógica y estado; los componentes se explican en ARCHITECTURE.md) ────────────

/** Store mínimo compatible con React (useSyncExternalStore), Vue y Svelte ($store). */
const store = `
  export interface Store<T> {
    get(): T;
    set(value: T): void;
    subscribe(listener: (value: T) => void): () => void;
  }

  export function createStore<T>(initial: T): Store<T> {
    let value = initial;
    const listeners = new Set<(value: T) => void>();
    return {
      get: () => value,
      set(next) {
        value = next;
        for (const listener of listeners) listener(value);
      },
      subscribe(listener) {
        listeners.add(listener);
        listener(value);
        return () => listeners.delete(listener);
      },
    };
  }
`;

const http = `
  const API_URL = import.meta.env.VITE_API_URL ?? "/api";

  export async function getJson<T>(path: string): Promise<T> {
    const res = await fetch(\`\${API_URL}\${path}\`);
    if (!res.ok) throw new Error(\`GET \${path}: \${res.status}\`);
    return (await res.json()) as T;
  }
`;

const userType = `
  export interface User {
    id: string;
    name: string;
    email: string;
  }

  export const displayName = (user: User) => \`\${user.name} <\${user.email}>\`;
`;

const frontendUsage = {
  es: "Úsalo desde un componente suscribiéndote al store: en React con `useSyncExternalStore(store.subscribe, store.get)`, en Vue copiando el valor a un `ref` en `subscribe`, en Svelte directamente con `$store`, en Solid y Angular con un signal que se actualiza en `subscribe`, y sin framework con `store.subscribe` actualizando el DOM. La URL de la API se configura en el cliente HTTP (con `VITE_API_URL` en los proyectos de Vite).",
  en: "Use it from a component by subscribing to the store: in React with `useSyncExternalStore(store.subscribe, store.get)`, in Vue by copying the value into a `ref` in `subscribe`, in Svelte directly with `$store`, in Solid and Angular with a signal updated in `subscribe`, and without a framework with `store.subscribe` updating the DOM. The API URL is set in the HTTP client (with `VITE_API_URL` in Vite projects).",
};

const fsd: ExampleSpec = {
  test: { kind: "store", module: "shared/lib/store" },
  description: {
    es: `La feature \`auth\` guarda la sesión (\`features/auth/model/session.ts\`) y carga el usuario a través de la API pública de la entidad \`user\` (\`entities/user\`), que usa el cliente HTTP de \`shared/api\`. ${frontendUsage.es}`,
    en: `The \`auth\` feature keeps the session (\`features/auth/model/session.ts\`) and loads the user through the public API of the \`user\` entity (\`entities/user\`), which uses the HTTP client in \`shared/api\`. ${frontendUsage.en}`,
  },
  files: [
    f("shared/lib/store.ts", store),
    f("shared/api/http.ts", http),
    f("entities/user/model/user.ts", userType),
    f("entities/user/api/get-user.ts", `
      import { getJson } from "@/shared/api/http";
      import type { User } from "@/entities/user/model/user";

      export const getUserById = (id: string) => getJson<User>(\`/users/\${id}\`);
    `),
    f("entities/user/index.ts", `
      export { getUserById } from "@/entities/user/api/get-user";
      export { displayName, type User } from "@/entities/user/model/user";
    `),
    f("features/auth/model/session.ts", `
      import { createStore } from "@/shared/lib/store";
      import { getUserById, type User } from "@/entities/user/index";

      export const currentUser = createStore<User | null>(null);

      export async function loadCurrentUser(id: string): Promise<void> {
        currentUser.set(await getUserById(id));
      }
    `),
    f("features/auth/index.ts", `
      export { currentUser, loadCurrentUser } from "@/features/auth/model/session";
    `),
  ],
};

const atomic: ExampleSpec = {
  test: { kind: "store", module: "lib/store" },
  description: {
    es: `Los componentes (átomos → páginas) solo pintan datos. La lógica está fuera de la UI: \`services/user-service.ts\` llama a la API, \`store/user-store.ts\` guarda el estado y \`lib/format.ts\` formatea. Una página conecta el store con los organismos. ${frontendUsage.es}`,
    en: `Components (atoms → pages) only render data. Logic lives outside the UI: \`services/user-service.ts\` calls the API, \`store/user-store.ts\` keeps the state and \`lib/format.ts\` formats. A page connects the store to the organisms. ${frontendUsage.en}`,
  },
  files: [
    f("lib/store.ts", store),
    f("lib/format.ts", `
      export const displayName = (user: { name: string; email: string }) => \`\${user.name} <\${user.email}>\`;
    `),
    f("services/http.ts", http),
    f("services/user-service.ts", `
      import { getJson } from "@/services/http";

      export interface User {
        id: string;
        name: string;
        email: string;
      }

      export const fetchUser = (id: string) => getJson<User>(\`/users/\${id}\`);
    `),
    f("store/user-store.ts", `
      import { createStore } from "@/lib/store";
      import { fetchUser, type User } from "@/services/user-service";

      export const userStore = createStore<User | null>(null);

      export async function loadUser(id: string): Promise<void> {
        userStore.set(await fetchUser(id));
      }
    `),
  ],
};

const featureBased: ExampleSpec = {
  test: { kind: "store", module: "shared/utils/store" },
  description: {
    es: `Todo lo de autenticación está en \`features/auth\` (tipos, API y estado) y se usa desde fuera solo a través de \`features/auth/index.ts\`. Lo genérico (cliente HTTP, store) está en \`shared\`. ${frontendUsage.es}`,
    en: `Everything about authentication is in \`features/auth\` (types, API and state) and is used from outside only through \`features/auth/index.ts\`. Generic code (HTTP client, store) is in \`shared\`. ${frontendUsage.en}`,
  },
  files: [
    f("shared/utils/store.ts", store),
    f("shared/api/http.ts", http),
    f("features/auth/types/user.ts", userType),
    f("features/auth/api/get-user.ts", `
      import { getJson } from "@/shared/api/http";
      import type { User } from "@/features/auth/types/user";

      export const getUser = (id: string) => getJson<User>(\`/users/\${id}\`);
    `),
    f("features/auth/state/session.ts", `
      import { createStore } from "@/shared/utils/store";
      import { getUser } from "@/features/auth/api/get-user";
      import type { User } from "@/features/auth/types/user";

      export const currentUser = createStore<User | null>(null);

      export async function loadCurrentUser(id: string): Promise<void> {
        currentUser.set(await getUser(id));
      }
    `),
    f("features/auth/index.ts", `
      export { currentUser, loadCurrentUser } from "@/features/auth/state/session";
      export { displayName, type User } from "@/features/auth/types/user";
    `),
  ],
};

const cleanFrontend: ExampleSpec = {
  test: { kind: "store", module: "presentation/state/store" },
  description: {
    es: `El caso de uso \`GetCurrentUser\` (aplicación) depende de la interfaz \`UserRepository\` (dominio); \`di/container.ts\` le inyecta la implementación HTTP (infraestructura). La presentación (\`presentation/state/session.ts\`) solo usa el contenedor y los tipos del dominio. ${frontendUsage.es}`,
    en: `The \`GetCurrentUser\` use case (application) depends on the \`UserRepository\` interface (domain); \`di/container.ts\` injects the HTTP implementation (infrastructure). Presentation (\`presentation/state/session.ts\`) only uses the container and domain types. ${frontendUsage.en}`,
  },
  files: [
    f("domain/entities/user.ts", `
      export interface User {
        id: string;
        name: string;
        email: string;
      }
    `),
    f("domain/repositories/user-repository.ts", `
      import type { User } from "@/domain/entities/user";

      export interface UserRepository {
        findById(id: string): Promise<User>;
      }
    `),
    f("application/use-cases/get-current-user.ts", `
      import type { User } from "@/domain/entities/user";
      import type { UserRepository } from "@/domain/repositories/user-repository";

      export class GetCurrentUser {
        private readonly users: UserRepository;

        constructor(users: UserRepository) {
          this.users = users;
        }

        execute(id: string): Promise<User> {
          return this.users.findById(id);
        }
      }
    `),
    f("infrastructure/api/http-user-repository.ts", `
      import type { User } from "@/domain/entities/user";
      import type { UserRepository } from "@/domain/repositories/user-repository";

      const API_URL = import.meta.env.VITE_API_URL ?? "/api";

      export class HttpUserRepository implements UserRepository {
        async findById(id: string): Promise<User> {
          const res = await fetch(\`\${API_URL}/users/\${id}\`);
          if (!res.ok) throw new Error(\`GET /users/\${id}: \${res.status}\`);
          return (await res.json()) as User;
        }
      }
    `),
    f("di/container.ts", `
      import { GetCurrentUser } from "@/application/use-cases/get-current-user";
      import { HttpUserRepository } from "@/infrastructure/api/http-user-repository";

      export const getCurrentUser = new GetCurrentUser(new HttpUserRepository());
    `),
    f("presentation/state/store.ts", store),
    f("presentation/state/session.ts", `
      import { createStore } from "@/presentation/state/store";
      import { getCurrentUser } from "@/di/container";
      import type { User } from "@/domain/entities/user";

      export const currentUser = createStore<User | null>(null);

      export async function loadCurrentUser(id: string): Promise<void> {
        currentUser.set(await getCurrentUser.execute(id));
      }
    `),
  ],
};

// ── Full stack ───────────────────────────────────────────────────────────────

const nextRoutes = (importFrom: string) => [
  f("app/api/users/[id]/route.ts", `
    import { getUser } from "${importFrom}";

    export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
      const user = await getUser((await params).id);
      return user ? Response.json(user) : Response.json({ error: "not found" }, { status: 404 });
    }
  `),
  f("app/api/users/route.ts", `
    import { createUser } from "${importFrom}";

    export async function POST(req: Request) {
      try {
        return Response.json(await createUser(await req.json()), { status: 201 });
      } catch (e) {
        return Response.json({ error: (e as Error).message }, { status: 400 });
      }
    }
  `),
];

const nextFeatureBased: ExampleSpec = {
  test: { kind: "facade", module: "server/services/user-service" },
  endpoint: "/api/users",
  description: {
    es: "La lógica de servidor (`server/services/user-service.ts` sobre `server/db`) la usan tanto los route handlers de `app/api/users` como la feature `auth`: una consulta para Server Components (`features/auth/queries`) y una Server Action (`features/auth/actions`).",
    en: "Server logic (`server/services/user-service.ts` on top of `server/db`) is used by the `app/api/users` route handlers and by the `auth` feature: a query for Server Components (`features/auth/queries`) and a Server Action (`features/auth/actions`).",
  },
  files: [
    f("types/user.ts", `
      export interface User {
        id: string;
        name: string;
        email: string;
      }
    `),
    f("server/db/users.ts", `
      import type { User } from "@/types/user";

      export const usersTable = new Map<string, User>();
    `),
    f("server/services/user-service.ts", `
      import { usersTable } from "@/server/db/users";
      import type { User } from "@/types/user";

      export async function getUser(id: string): Promise<User | undefined> {
        return usersTable.get(id);
      }

      export async function createUser(input: { name: string; email: string }): Promise<User> {
        if (!input?.name?.trim()) throw new Error("name is required");
        if (!${EMAIL_RE}.test(input?.email ?? "")) throw new Error("invalid email");
        const user = { id: crypto.randomUUID(), name: input.name.trim(), email: input.email };
        usersTable.set(user.id, user);
        return user;
      }
    `),
    f("features/auth/queries/get-user.ts", `
      import { getUser } from "@/server/services/user-service";

      export const getCurrentUser = (id: string) => getUser(id);
    `),
    f("features/auth/actions/create-user.ts", `
      "use server";

      import { createUser } from "@/server/services/user-service";

      export async function signUp(formData: FormData) {
        return createUser({ name: String(formData.get("name")), email: String(formData.get("email")) });
      }
    `),
    ...nextRoutes("@/server/services/user-service"),
  ],
};

const nextClean: ExampleSpec = {
  test: { kind: "facade", module: "di/container" },
  endpoint: "/api/users",
  description: {
    es: "Los route handlers de `app/api/users` (presentación) usan los casos de uso a través de `di/container.ts`. Los casos de uso dependen de la interfaz del dominio, que implementa el repositorio en memoria de la infraestructura.",
    en: "The `app/api/users` route handlers (presentation) use the use cases through `di/container.ts`. Use cases depend on the domain interface, implemented by the in-memory repository in the infrastructure.",
  },
  files: [
    f("domain/entities/user.ts", `
      export interface User {
        id: string;
        name: string;
        email: string;
      }
    `),
    f("domain/repositories/user-repository.ts", `
      import type { User } from "@/domain/entities/user";

      export interface UserRepository {
        findById(id: string): Promise<User | undefined>;
        save(user: User): Promise<void>;
      }
    `),
    f("application/use-cases/user-use-cases.ts", `
      import type { User } from "@/domain/entities/user";
      import type { UserRepository } from "@/domain/repositories/user-repository";

      export class UserUseCases {
        private readonly users: UserRepository;

        constructor(users: UserRepository) {
          this.users = users;
        }

        getUser(id: string): Promise<User | undefined> {
          return this.users.findById(id);
        }

        async createUser(input: { name: string; email: string }): Promise<User> {
          if (!input?.name?.trim()) throw new Error("name is required");
          if (!${EMAIL_RE}.test(input?.email ?? "")) throw new Error("invalid email");
          const user = { id: crypto.randomUUID(), name: input.name.trim(), email: input.email };
          await this.users.save(user);
          return user;
        }
      }
    `),
    f("infrastructure/repositories/in-memory-user-repository.ts", `
      import type { User } from "@/domain/entities/user";
      import type { UserRepository } from "@/domain/repositories/user-repository";

      export class InMemoryUserRepository implements UserRepository {
        private readonly users = new Map<string, User>();

        async findById(id: string): Promise<User | undefined> {
          return this.users.get(id);
        }

        async save(user: User): Promise<void> {
          this.users.set(user.id, user);
        }
      }
    `),
    f("di/container.ts", `
      import { UserUseCases } from "@/application/use-cases/user-use-cases";
      import { InMemoryUserRepository } from "@/infrastructure/repositories/in-memory-user-repository";

      const useCases = new UserUseCases(new InMemoryUserRepository());

      export const getUser = (id: string) => useCases.getUser(id);
      export const createUser = (input: { name: string; email: string }) => useCases.createUser(input);
    `),
    ...nextRoutes("@/di/container"),
  ],
};

/** Endpoints de SvelteKit (+server.ts) en /api/users sobre una fachada con getUser y createUser. */
const svelteKitRoutes = (importFrom: string) => [
  f("~/src/routes/api/users/[id]/+server.ts", `
    import { json } from "@sveltejs/kit";
    import { getUser } from "${importFrom}";

    export async function GET({ params }: { params: { id: string } }) {
      const user = await getUser(params.id);
      return user ? json(user) : json({ error: "not found" }, { status: 404 });
    }
  `),
  f("~/src/routes/api/users/+server.ts", `
    import { json } from "@sveltejs/kit";
    import { createUser } from "${importFrom}";

    export async function POST({ request }: { request: Request }) {
      try {
        return json(await createUser(await request.json()), { status: 201 });
      } catch (e) {
        return json({ error: (e as Error).message }, { status: 400 });
      }
    }
  `),
];

const sveltekitFeatureBased: ExampleSpec = {
  test: { kind: "facade", module: "server/services/user-service" },
  endpoint: "/api/users",
  description: {
    es: "La lógica de servidor (`server/services/user-service.ts` sobre `server/db`) la usan los endpoints de `src/routes/api/users` y la feature `auth` (`features/auth/server`), que la expone para las cargas de datos (`+page.server.ts`).",
    en: "Server logic (`server/services/user-service.ts` on top of `server/db`) is used by the `src/routes/api/users` endpoints and by the `auth` feature (`features/auth/server`), which exposes it to data loading (`+page.server.ts`).",
  },
  files: [
    f("types/user.ts", `
      export interface User {
        id: string;
        name: string;
        email: string;
      }
    `),
    f("server/db/users.ts", `
      import type { User } from "@/types/user";

      export const usersTable = new Map<string, User>();
    `),
    f("server/services/user-service.ts", `
      import { usersTable } from "@/server/db/users";
      import type { User } from "@/types/user";

      export async function getUser(id: string): Promise<User | undefined> {
        return usersTable.get(id);
      }

      export async function createUser(input: { name: string; email: string }): Promise<User> {
        if (!input?.name?.trim()) throw new Error("name is required");
        if (!${EMAIL_RE}.test(input?.email ?? "")) throw new Error("invalid email");
        const user = { id: crypto.randomUUID(), name: input.name.trim(), email: input.email };
        usersTable.set(user.id, user);
        return user;
      }
    `),
    f("features/auth/server/current-user.ts", `
      import { getUser } from "@/server/services/user-service";

      export const loadCurrentUser = (id: string) => getUser(id);
    `),
    ...svelteKitRoutes("@/server/services/user-service"),
  ],
};

const sveltekitClean: ExampleSpec = {
  test: { kind: "facade", module: "server/di/container" },
  endpoint: "/api/users",
  description: {
    es: "Los endpoints de `src/routes/api/users` (presentación) usan los casos de uso a través de `server/di/container.ts`. Los casos de uso dependen de la interfaz del dominio, que implementa el repositorio en memoria de `server/infrastructure`.",
    en: "The `src/routes/api/users` endpoints (presentation) use the use cases through `server/di/container.ts`. Use cases depend on the domain interface, implemented by the in-memory repository in `server/infrastructure`.",
  },
  files: [
    f("domain/entities/user.ts", `
      export interface User {
        id: string;
        name: string;
        email: string;
      }
    `),
    f("domain/repositories/user-repository.ts", `
      import type { User } from "@/domain/entities/user";

      export interface UserRepository {
        findById(id: string): Promise<User | undefined>;
        save(user: User): Promise<void>;
      }
    `),
    f("application/use-cases/user-use-cases.ts", `
      import type { User } from "@/domain/entities/user";
      import type { UserRepository } from "@/domain/repositories/user-repository";

      export class UserUseCases {
        private readonly users: UserRepository;

        constructor(users: UserRepository) {
          this.users = users;
        }

        getUser(id: string): Promise<User | undefined> {
          return this.users.findById(id);
        }

        async createUser(input: { name: string; email: string }): Promise<User> {
          if (!input?.name?.trim()) throw new Error("name is required");
          if (!${EMAIL_RE}.test(input?.email ?? "")) throw new Error("invalid email");
          const user = { id: crypto.randomUUID(), name: input.name.trim(), email: input.email };
          await this.users.save(user);
          return user;
        }
      }
    `),
    f("server/infrastructure/repositories/in-memory-user-repository.ts", `
      import type { User } from "@/domain/entities/user";
      import type { UserRepository } from "@/domain/repositories/user-repository";

      export class InMemoryUserRepository implements UserRepository {
        private readonly users = new Map<string, User>();

        async findById(id: string): Promise<User | undefined> {
          return this.users.get(id);
        }

        async save(user: User): Promise<void> {
          this.users.set(user.id, user);
        }
      }
    `),
    f("server/di/container.ts", `
      import { UserUseCases } from "@/application/use-cases/user-use-cases";
      import { InMemoryUserRepository } from "@/server/infrastructure/repositories/in-memory-user-repository";

      const useCases = new UserUseCases(new InMemoryUserRepository());

      export const getUser = (id: string) => useCases.getUser(id);
      export const createUser = (input: { name: string; email: string }) => useCases.createUser(input);
    `),
    ...svelteKitRoutes("@/server/di/container"),
  ],
};

/** Endpoints de Astro en /api/users, renderizados en servidor (prerender = false). */
const astroRoutes = (importFrom: string) => [
  f("pages/api/users/[id].ts", `
    import type { APIRoute } from "astro";
    import { getUser } from "${importFrom}";

    export const prerender = false;

    export const GET: APIRoute = async ({ params }) => {
      const user = await getUser(params.id ?? "");
      return user ? Response.json(user) : Response.json({ error: "not found" }, { status: 404 });
    };
  `),
  f("pages/api/users/index.ts", `
    import type { APIRoute } from "astro";
    import { createUser } from "${importFrom}";

    export const prerender = false;

    export const POST: APIRoute = async ({ request }) => {
      try {
        return Response.json(await createUser(await request.json()), { status: 201 });
      } catch (e) {
        return Response.json({ error: (e as Error).message }, { status: 400 });
      }
    };
  `),
];

/** Los archivos de un ejemplo de Next sin sus rutas (app/), para reutilizar su dominio en Astro. */
const withoutNextRoutes = (spec: ExampleSpec) => spec.files.filter((file) => !file.path.startsWith("app/"));

/** Rutas de recursos de React Router en /api/users (convención flat routes). */
const reactRouterRoutes = (importFrom: string) => [
  f("routes/api.users.$id.ts", `
    import { getUser } from "${importFrom}";

    export async function loader({ params }: { params: Record<string, string | undefined> }) {
      const user = await getUser(params.id ?? "");
      return user ? Response.json(user) : Response.json({ error: "not found" }, { status: 404 });
    }
  `),
  f("routes/api.users.ts", `
    import { createUser } from "${importFrom}";

    export async function action({ request }: { request: Request }) {
      try {
        return Response.json(await createUser(await request.json()), { status: 201 });
      } catch (e) {
        return Response.json({ error: (e as Error).message }, { status: 400 });
      }
    }
  `),
];

/**
 * Los archivos de un ejemplo de Next con su código de servidor movido a `.server/` (la convención de React
 * Router), sin sus rutas: `moves` indica a dónde pasa cada carpeta (p. ej. server → .server).
 */
const toDotServer = (spec: ExampleSpec, moves: Record<string, string>) =>
  withoutNextRoutes(spec).map((file) => {
    let { path, content } = file;
    for (const [from, to] of Object.entries(moves)) {
      if (path.startsWith(`${from}/`)) path = `${to}/${path.slice(from.length + 1)}`;
      content = content.replaceAll(`"@/${from}/`, `"@/${to}/`);
    }
    return { path, content };
  });

/** Endpoints de Nitro (Nuxt) sobre un servicio; `service` es el import desde la carpeta de la API. */
const nuxtApi = (dir: string, service: string) => [
  f(`${dir}/[id].get.ts`, `
    import { getUser } from "${service}";

    export default defineEventHandler(async (event) => {
      const user = await getUser(getRouterParam(event, "id") ?? "");
      if (!user) throw createError({ statusCode: 404, statusMessage: "not found" });
      return user;
    });
  `),
  f(`${dir}/index.post.ts`, `
    import { createUser } from "${service}";

    export default defineEventHandler(async (event) => {
      try {
        setResponseStatus(event, 201);
        return await createUser(await readBody(event));
      } catch (e) {
        throw createError({ statusCode: 400, statusMessage: (e as Error).message });
      }
    });
  `),
];

const userService = (typeImport: string) => `
  import type { User } from "${typeImport}";

  const users = new Map<string, User>();

  export async function getUser(id: string): Promise<User | undefined> {
    return users.get(id);
  }

  export async function createUser(input: { name: string; email: string }): Promise<User> {
    if (!input?.name?.trim()) throw new Error("name is required");
    if (!${EMAIL_RE}.test(input?.email ?? "")) throw new Error("invalid email");
    const user = { id: crypto.randomUUID(), name: input.name.trim(), email: input.email };
    users.set(user.id, user);
    return user;
  }
`;

const nuxtFeatureBased: ExampleSpec = {
  test: { kind: "facade", module: "~/server/services/user-service" },
  endpoint: "/api/users",
  description: {
    es: "El servidor (`server/api/users`, sobre `server/services/user-service.ts`) y la app comparten el tipo de `shared/types/user.ts`. La feature `auth` lo consume con el composable `useUser`, que llama a la API con `useFetch`: la app nunca importa código del servidor.",
    en: "The server (`server/api/users`, on top of `server/services/user-service.ts`) and the app share the type in `shared/types/user.ts`. The `auth` feature consumes it with the `useUser` composable, which calls the API with `useFetch`: the app never imports server code.",
  },
  files: [
    f("~/shared/types/user.ts", `
      export interface User {
        id: string;
        name: string;
        email: string;
      }
    `),
    f("~/server/services/user-service.ts", userService("#shared/types/user")),
    ...nuxtApi("~/server/api/users", "../../services/user-service"),
    f("features/auth/composables/use-user.ts", `
      import type { User } from "#shared/types/user";

      export const useUser = (id: string) => useFetch<User>(\`/api/users/\${id}\`);
    `),
  ],
};

const nuxtLayers: ExampleSpec = {
  test: { kind: "facade", module: "~/layers/auth/server/services/user-service" },
  endpoint: "/api/users",
  description: {
    es: "Todo el dominio de autenticación vive en la capa `layers/auth`: su API (`server/api/users`, sobre `server/services/user-service.ts`) y el composable `useUser` que la consume. Otras capas solo pueden usar `auth` y `base`.",
    en: "The whole authentication domain lives in the `layers/auth` layer: its API (`server/api/users`, on top of `server/services/user-service.ts`) and the `useUser` composable that consumes it. Other layers can only use `auth` and `base`.",
  },
  files: [
    f("~/layers/auth/shared/user.ts", `
      export interface User {
        id: string;
        name: string;
        email: string;
      }
    `),
    f("~/layers/auth/server/services/user-service.ts", userService("../../shared/user")),
    ...nuxtApi("~/layers/auth/server/api/users", "../../services/user-service"),
    f("~/layers/auth/app/composables/use-user.ts", `
      import type { User } from "../../shared/user";

      export const useUser = (id: string) => useFetch<User>(\`/api/users/\${id}\`);
    `),
  ],
};

export const ARCHITECTURE_EXAMPLES: Record<string, ExampleSpec> = {
  layered,
  clean,
  hexagonal,
  ddd,
  "vertical-slice": verticalSlice,
  "nest-modular": nestModular,
  "sveltekit-feature-based": sveltekitFeatureBased,
  "sveltekit-clean": sveltekitClean,
  "astro-feature-based": {
    test: { kind: "facade", module: "server/services/user-service" },
    endpoint: "/api/users",
    description: {
      es: "La lógica de servidor (`server/services/user-service.ts` sobre `server/db`) la usan los endpoints de `pages/api/users` y la feature `auth` (`features/auth/server`), que la expone al frontmatter de las páginas renderizadas en servidor.",
      en: "Server logic (`server/services/user-service.ts` on top of `server/db`) is used by the `pages/api/users` endpoints and by the `auth` feature (`features/auth/server`), which exposes it to the frontmatter of server-rendered pages.",
    },
    files: [
      ...withoutNextRoutes(nextFeatureBased).filter((file) => !file.path.startsWith("features/")),
      f("features/auth/server/current-user.ts", `
        import { getUser } from "@/server/services/user-service";

        export const loadCurrentUser = (id: string) => getUser(id);
      `),
      ...astroRoutes("@/server/services/user-service"),
    ],
  },
  "react-router-feature-based": {
    test: { kind: "facade", module: ".server/services/user-service" },
    endpoint: "/api/users",
    description: {
      es: "La lógica de servidor (`.server/services/user-service.ts` sobre `.server/db`) la usan las rutas de recursos `routes/api.users.ts` y `routes/api.users.$id.ts`, y la feature `auth` (`features/auth/.server`), que la expone a los loaders.",
      en: "Server logic (`.server/services/user-service.ts` on top of `.server/db`) is used by the `routes/api.users.ts` and `routes/api.users.$id.ts` resource routes, and by the `auth` feature (`features/auth/.server`), which exposes it to loaders.",
    },
    files: [
      ...toDotServer(nextFeatureBased, { server: ".server" }).filter((file) => !file.path.startsWith("features/")),
      f("features/auth/.server/current-user.ts", `
        import { getUser } from "@/.server/services/user-service";

        export const loadCurrentUser = (id: string) => getUser(id);
      `),
      ...reactRouterRoutes("@/.server/services/user-service"),
    ],
  },
  "react-router-clean": {
    ...nextClean,
    test: { kind: "facade", module: ".server/di/container" },
    description: {
      es: "Las rutas de recursos de `routes/` (presentación) usan los casos de uso a través de `.server/di/container.ts`. Los casos de uso dependen de la interfaz del dominio, que implementa el repositorio en memoria de `.server/infrastructure`.",
      en: "The resource routes in `routes/` (presentation) use the use cases through `.server/di/container.ts`. Use cases depend on the domain interface, implemented by the in-memory repository in `.server/infrastructure`.",
    },
    files: [
      ...toDotServer(nextClean, { infrastructure: ".server/infrastructure", di: ".server/di" }),
      ...reactRouterRoutes("@/.server/di/container"),
    ],
  },
  "astro-clean": {
    ...nextClean,
    description: {
      es: "Los endpoints de `pages/api/users` (presentación) usan los casos de uso a través de `di/container.ts`. Los casos de uso dependen de la interfaz del dominio, que implementa el repositorio en memoria de la infraestructura.",
      en: "The `pages/api/users` endpoints (presentation) use the use cases through `di/container.ts`. Use cases depend on the domain interface, implemented by the in-memory repository in the infrastructure.",
    },
    files: [...withoutNextRoutes(nextClean), ...astroRoutes("@/di/container")],
  },
  fsd,
  atomic,
  "feature-based": featureBased,
  "clean-frontend": cleanFrontend,
  "next-feature-based": nextFeatureBased,
  "next-clean": nextClean,
  "nuxt-feature-based": nuxtFeatureBased,
  "nuxt-layers": nuxtLayers,
};
