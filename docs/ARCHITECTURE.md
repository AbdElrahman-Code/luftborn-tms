# Architecture

A layered, feature-first Angular architecture that applies Clean Architecture's **dependency rule** without the ceremony that a 4-screen app doesn't need. Lint enforces the boundaries, so they aren't just a convention.

## 1. Layers and the dependency rule

```
           ┌──────────────────────────────────────────────┐
           │  pages/      smart containers (routing, DI)  │
           └───────────────┬──────────────────────────────┘
                           │ uses
     ┌─────────────────────▼──────────┐    ┌──────────────────────────┐
     │  state/   application layer    │    │  ui/  presentational     │
     │  TaskStore (facade, signals)   │    │  input()/output() only   │
     └───────────────┬────────────────┘    └────────────┬─────────────┘
                     │ depends on the abstraction       │
     ┌───────────────▼────────────────┐                 │
     │  data/  TaskGateway  (PORT)    │                 │
     │         HttpTaskGateway (ADAPTER: httpResource)  │
     └───────────────┬────────────────┘                 │
                     │                                  │
     ┌───────────────▼──────────────────────────────────▼─────────┐
     │  domain/   pure TypeScript: models, rules, calculations     │
     │            (isOverdue, dueLabel, filters, stats) — no Angular│
     └─────────────────────────────────────────────────────────────┘
```

**Rule: dependencies point inward, towards `domain/`.** `domain` imports nothing. `ui` sees only `domain` types. Only `pages` touch the store. The store knows the `TaskGateway` *abstraction*, never `HttpClient`.

| Layer | Knows about | Must not know about | Tested with |
|---|---|---|---|
| `domain/` | nothing | Angular, HTTP, UI | plain unit tests (fastest, no TestBed) |
| `data/` | domain, HttpClient | UI, store | `HttpTestingController` |
| `state/` | domain, `TaskGateway` (port) | HTTP, components | `FakeTaskGateway` |
| `ui/` | domain types | store, gateway, HTTP | component tests, Material harnesses |
| `pages/` | state, ui, dialog service | HTTP | integration tests |

## 2. Folder map

```
src/app/
├── core/                    app-wide plumbing, created once
│   ├── http/                interceptors: error → cache → retry
│   ├── i18n/                Transloco loader, LanguageService (lang/dir sync)
│   ├── layout/              shell: header, sidebar, activity drawer
│   └── theme/               design tokens, contrast utility
├── mock-backend/            DEMO-ONLY infrastructure: in-memory API + localStorage
├── shared/ui/               generic presentational parts (avatar, skeleton, empty state, error banner, confirm dialog)
├── features/
│   ├── tasks/               the core feature (layers above)
│   │   ├── domain/  data/  state/  ui/  forms/  pages/
│   │   └── index.ts         PUBLIC API: the only file other features may import
│   ├── dashboard/           composes tasks' BoardPage + stat cards
│   ├── analytics/           charts (lazy, @defer)
│   ├── team/                users and their workload
│   └── settings/            language, reset demo data
└── app.config.ts / app.routes.ts   composition root: the only place adapters are chosen
```

## 3. Why these choices (short ADRs)

**ADR-1: Feature-first, not type-first.** Folders are grouped by feature (`tasks/`), not by type (`components/`, `services/`). A change to "tasks" touches one folder, and each feature is a lazy chunk.

**ADR-2: A port for data access (Dependency Inversion).** `TaskStore` depends on `abstract class TaskGateway`. `app.config.ts` binds it to `HttpTaskGateway`. Benefits:
- Store tests use an in-memory fake: no HTTP mocking, no timing problems.
- The backend can change (a real REST API, WebSocket, IndexedDB offline mode) without touching the store or the UI.
- An abstract class works as its own DI token, with no `InjectionToken` boilerplate.

**ADR-3: Signals store as a facade, not NgRx.** The state is small: one entity list, filters and derived data. A service built on `signal()`/`computed()` covers it with no extra dependency, and every line can be explained. The store is the only way into the data, so moving to NgRx SignalStore later would only change that one file.

**ADR-4: Business rules are pure functions in `domain/`.** `isOverdue`, `dueLabel` and the stats calculations take `today` as a parameter. They are deterministic, framework-free, and tested without TestBed. The store's `computed()`s only call them.

**ADR-5: Smart/presentational split.** Only `pages/` inject services. `ui/` components are pure functions of their inputs, use `OnPush` + signals, and are reusable and easy to test.

**ADR-6: The composition root picks the infrastructure.** `app.config.ts` is the one place that wires the in-memory backend, the interceptors and the gateway adapter. Removing the mock backend for a real API is a one-line change there.

**ADR-7: Public API per feature.** Each feature exposes an `index.ts`. Lint stops anything outside a feature from reaching into its internals.

## 4. Enforcement

- **ESLint `eslint-plugin-boundaries`** encodes the table in §1. A wrong-way import (for example `ui → state`, `domain → @angular/*`, or `dashboard → tasks/state/task.store`) fails `npm run lint` and the pre-commit hook.
- **Path aliases** (`@core/*`, `@shared/*`, `@features/*`) keep imports readable and layer-revealing.
- **Cycle check:** the architecture scan reports no circular dependencies (see README "Verification").

## 5. Data flow example: dragging a card to "Done"

1. `TaskColumn` (ui) emits `move({ id, to: 'done', index })`. It knows nothing else.
2. `BoardPage` (page) calls `store.moveTo(id, 'done', index)`.
3. `TaskStore` (state) applies an **optimistic** update to its signal, so the UI reacts in the same frame. It then calls `gateway.patchStatus(...)`.
4. `HttpTaskGateway` (data) sends `PATCH api/tasks/:id`, which passes through error → cache → retry.
5. On success, the cache interceptor runs `invalidateFor()` and the store reloads the resource. On failure, the store **rolls back** to the snapshot and shows a snackbar.
6. `TaskEventsService` records a `moved` event, and the activity feed in the bell drawer shows it.
