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

**Rule: dependencies point inward, towards `domain/`.** `domain` imports nothing but the pure `shared/kernel`. `ui` sees only `domain` types. Only `pages` touch the store. The store knows the `TaskGateway` *abstraction*, never `HttpClient`.

| Layer | Knows about | Must not know about | Tested with |
|---|---|---|---|
| `domain/` | `shared/kernel` only | Angular, HTTP, UI | plain unit tests (fastest, no TestBed) |
| `data/` | domain, HttpClient | UI, store | `HttpTestingController` |
| `state/` | domain, `TaskGateway` (port) | HTTP, components | `FakeTaskGateway` |
| `ui/` | domain types | store, gateway, HTTP | component tests, Material harnesses |
| `pages/` | state, ui, dialog service | HTTP | integration tests |

## 2. Folder map

```
src/
├── main.ts                     bootstrap
├── app/
│   ├── app.config.ts           composition root: picks the adapters, binds the ports
│   ├── app.routes.ts           lazy routes (dashboard, tasks, analytics, team, settings)
│   ├── app.ts                  root component: just the shell
│   ├── core/                   app-wide plumbing, created once; imports no feature
│   │   ├── http/               interceptors: error → cache → retry, AppError
│   │   ├── i18n/               Transloco loader, LanguageService (lang/dir sync)
│   │   ├── layout/             shell, header, sidebar, activity drawer, NEW_TASK_ACTION port
│   │   ├── state/              SearchStore, ports: ActivityFeed, DemoData
│   │   └── theme/              design tokens, Material defaults
│   ├── mock-backend/           DEMO-ONLY: in-memory API, localStorage, seed, DemoDataService
│   ├── shared/                 generic, feature-agnostic; imports neither core nor features
│   │   ├── kernel/             pure TypeScript shared with every domain/ (pluralKey); no Angular
│   │   ├── styles/             SCSS tokens and mixins
│   │   ├── ui/                 avatar, skeleton, empty state, error banner, confirm dialog, stat card, charts
│   │   └── utils/              clock (NOW), active language, delayed flag, phone breakpoint
│   └── features/
│       ├── tasks/              the core feature (layers in section 1)
│       │   ├── domain/         task model, isOverdue, search, sort, order, stats, due labels
│       │   ├── data/           TaskGateway (port), HttpTaskGateway (adapter), provideTasksData
│       │   ├── state/          TaskStore, TaskEventsService, notifier, order storage
│       │   ├── forms/          form factory, validators, error messages
│       │   ├── ui/             board, column, card, table, filter bar/sheet, form dialog, ...
│       │   ├── pages/          BoardPage, TaskListPage, shared page logic (task-view)
│       │   ├── task-dialog.service.ts   opens the form and the delete question
│       │   ├── provide-tasks.ts         binds the adapter and implements core's ports
│       │   └── index.ts        PUBLIC API: the only file other features may import
│       ├── dashboard/          stat cards (shared/ui) above the tasks feature's BoardPage
│       ├── analytics/          charts (placeholder)
│       ├── team/               users and their workload (placeholder)
│       └── settings/           language, reset demo data (through the DemoData port)
└── testing/                    test-only helpers: fakes, fixtures, harnesses, Transloco
```

Path aliases (`tsconfig.json`): `@core/*`, `@shared/*`, `@features/*`, `@mock-backend/*`, `@testing/*`. Imports inside the same folder stay relative.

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

**ADR-8: Core declares ports, features implement them.** The shell lives in `core/` but needs three things only a feature has: the "New Task" action, the activity feed for the bell, and a reaction to "Reset demo data". Core may not import a feature, so it declares the shape and the feature fills it in:

| Port (in core) | Kind | Implemented by | Bound in |
|---|---|---|---|
| `NEW_TASK_ACTION` (`core/layout/new-task-action.ts`) | `InjectionToken<() => void>` | a lazy `import()` of `TaskDialogService.open()` | `provideTasks()` |
| `ActivityFeed` (`core/state/activity-feed.ts`) | abstract class, `events` signal | `TaskEventsService` | `provideTasks()` |
| `DemoData` (`core/state/demo-data.ts`) | abstract class: `reset()`, `version`, `onReset()` | `DemoDataService` (mock-backend) | `provideMockApi()` |

`app.config.ts` lists `provideMockApi()` and `provideTasks()`; that is the only place the pieces meet. Consequences: every port is optional where it is injected (no feature → no New Task button, an empty drawer, no reset section), so dropping the mock backend or a feature does not break core. The New Task action loads the dialog service, and the store behind it, on the first press, so neither weighs on the initial bundle. The search is the opposite direction and needs no port: `TaskStore` (a feature) reads `SearchStore` (core) directly, and `SearchStore` is the single source of truth for the search text (`clearFilters()` empties the box).

Alternatives rejected: moving "New Task" handling into `app.ts` would make the root component a second composition root with UI logic; an event bus would hide the dependency instead of naming it.

## 4. Enforcement

- **ESLint `eslint-plugin-boundaries`** (v7, `boundaries/dependencies` in `eslint.config.js`) encodes the table in §1. A wrong-way import fails `npm run lint` and the pre-commit hook:
  - `domain` imports only `domain` and `shared/kernel`, and no package at all (its specs may use `@testing`);
  - `shared/kernel` (pure TypeScript shared by every layer, e.g. `pluralKey`) imports only `shared/kernel`, and no package or Angular at all;
  - `ui` may not import `state`, `data` or `pages`;
  - `state` may not import `ui`, `pages` or `@angular/common/http`;
  - `data` may not import `ui`, `state` or `pages`;
  - `core` may not import any feature, nor `mock-backend` outside specs;
  - `shared` may not import `core` or a feature;
  - only specs import `src/testing`;
  - a feature, and the demo backend, reach another feature only through its `index.ts`;
  - the composition root (`main.ts`, `app.config.ts`, `app.routes.ts`, `app.ts`) may wire everything.
- **Path aliases** (`@core/*`, `@shared/*`, `@features/*`, `@mock-backend/*`, `@testing/*`) keep imports readable and layer-revealing.
- **Cycle check:** `npx madge --circular` and the clean-architecture scan report no circular dependencies.

## 5. Data flow example: dragging a card to "Done"

1. `TaskColumn` (ui) emits `move({ id, to: 'done', index })`. It knows nothing else.
2. `BoardPage` (page) calls `store.moveTo(id, 'done', index)`.
3. `TaskStore` (state) applies an **optimistic** update to its signal, so the UI reacts in the same frame. It then calls `gateway.patchStatus(...)`.
4. `HttpTaskGateway` (data) sends `PATCH api/tasks/:id`, which passes through error → cache → retry.
5. On success, the cache interceptor runs `invalidateFor()`, so the cached GET of the list is dropped, and the gateway reloads the list once the last mutation has settled. On failure, the store **rolls back** to the snapshot and shows a snackbar.
6. `TaskEventsService` records a `moved` event, and the activity feed in the bell drawer shows it.
