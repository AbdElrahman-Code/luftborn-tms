# Luftborn Task Manager

A task management dashboard built with **Angular 21**, for the Luftborn Senior Front-End assignment. It is a pixel-exact copy of the Figma design, uses a clean, lint-enforced architecture, and works in English and Arabic (RTL).

[![CI](https://github.com/AbdElrahman-Code/luftborn-tms/actions/workflows/ci.yml/badge.svg)](https://github.com/AbdElrahman-Code/luftborn-tms/actions/workflows/ci.yml)
![Angular 21](https://img.shields.io/badge/Angular-21-DD0031?logo=angular)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript)
![Coverage 99%](https://img.shields.io/badge/coverage-99%25-brightgreen)

**Live demo:** https://abdelrahman-code.github.io/luftborn-tms/

The demo needs no backend: the mock API runs inside the browser and saves your changes in `localStorage`. To start over, use **Settings → Reset demo data**.

![Figma reference](docs/design/overview.png)

<sub>The Figma frame the app reproduces. Measured fidelity: [docs/design/fidelity-report.md](docs/design/fidelity-report.md) (88/88 checks pass at 1920×1080). App screenshots: [docs/screenshots](docs/screenshots).</sub>

---

## Contents

- [Features](#features)
- [Tech stack and why](#tech-stack-and-why)
- [Getting started](#getting-started)
- [Scripts](#scripts)
- [Architecture](#architecture)
- [State management and data flow](#state-management-and-data-flow)
- [Design fidelity](#design-fidelity)
- [Testing](#testing)
- [Performance](#performance)
- [Accessibility and internationalisation](#accessibility-and-internationalisation)
- [CI/CD and deployment](#cicd-and-deployment)
- [Code quality and git workflow](#code-quality-and-git-workflow)
- [Known limitations and trade-offs](#known-limitations-and-trade-offs)
- [Future improvements](#future-improvements)

---

## Features

| Area                         | What you can do                                                                                                                                                                                                                                                                 |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dashboard** (`/dashboard`) | Four live stat cards (total, completed, in progress, overdue) and a three-column board (To Do / In Progress / Done) with **drag and drop**. Overdue tasks sort first and carry a red stripe.                                                                                    |
| **Tasks**                    | Create and edit in a modal form (reactive forms, custom validators, dynamic tag list), delete with a confirmation dialog, and move between columns by drag and drop **or** with the keyboard through the card menu ("Move to"). Updates are optimistic, with rollback on error. |
| **Filter and search**        | Filter by status, priority and assignee. The header search filters live (debounced) on every page that lists tasks.                                                                                                                                                             |
| **Task list** (`/tasks`)     | Sortable, paginated table of all tasks with the same filters.                                                                                                                                                                                                                   |
| **Analytics** (`/analytics`) | Tasks by status (doughnut), by priority (bars) and completed per day for the last 7 days. The charts are hand-built SVG, loaded with `@defer`.                                                                                                                                  |
| **Team** (`/team`)           | A stat row and one card per person with their counts and progress. Click a person to see their tasks.                                                                                                                                                                           |
| **Activity feed**            | The 🔔 bell opens a drawer of recent activity (created, updated, moved, deleted), seeded from the task timestamps, with an unread badge and a screen-reader announcement.                                                                                                       |
| **Settings** (`/settings`)   | Switch language (English / العربية) and reset the demo data.                                                                                                                                                                                                                    |
| **States**                   | Skeleton loaders, empty states, and error banners with retry on every data view.                                                                                                                                                                                                |

The Calendar menu item is shown but disabled ("Coming soon"); it is outside the brief's scope.

## Tech stack and why

| Choice                                                        | Why                                                                                                                                                                                                                      |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Angular 21**, standalone, **zoneless**, **signals**, OnPush | Fine-grained reactivity without Zone.js; less change detection work and simpler mental model.                                                                                                                            |
| **`httpResource`** + functional interceptors                  | Declarative, signal-based reads; cross-cutting concerns (cache, retry, errors) live in one place.                                                                                                                        |
| **Angular Material** + CDK                                    | Accessible dialogs, menus, table, paginator and drag-and-drop. Styled to Figma through design tokens and Material's official override mixins, never by fighting its internal classes.                                    |
| **SCSS design tokens** (`--tms-*`)                            | Every Figma value is defined once. Components use tokens only.                                                                                                                                                           |
| **Transloco**                                                 | Runtime language switching with lazy, per-feature translation scopes (EN + AR).                                                                                                                                          |
| **angular-in-memory-web-api** + `localStorage`                | A real HTTP layer (interceptors, errors, latency) with no server, so the live demo works on GitHub Pages. Seeded from the brief's `tasks.json` / `statistics.json`.                                                      |
| **Hand-built SVG charts**                                     | The brief allows "Chart.js or similar". Three small charts did not justify a ~200 kB canvas library. SVG uses the design tokens, works with RTL, and is readable by screen readers (each chart has a hidden data table). |
| **Vitest** (Angular's unit-test builder)                      | Fast tests, jsdom, coverage threshold enforced.                                                                                                                                                                          |
| **ESLint** + `eslint-plugin-boundaries`                       | The architecture's dependency rules are enforced by lint, not only by convention.                                                                                                                                        |
| **Prettier, Husky, lint-staged, commitlint**                  | Consistent formatting and conventional commits on every commit.                                                                                                                                                          |
| **GitHub Actions, GitHub Pages, Docker + nginx**              | CI quality gates, a public demo, and a production-like container with a strict CSP.                                                                                                                                      |

## Getting started

**Prerequisites:** Node.js 22+ and npm.

```bash
git clone https://github.com/AbdElrahman-Code/luftborn-tms.git
cd luftborn-tms
npm ci
npm start            # http://localhost:4200
```

**Environment configuration:** none is needed. There are no environment variables or API keys; the mock backend runs in the browser.

**Docker** (production build served by nginx):

```bash
docker compose up --build    # http://localhost:8080
```

**Seed data:** the app seeds from `senior-frontend-test/data-fetching/*.json`. Refresh them with `node senior-frontend-test/data-fetching/generate-data.js`. At start-up the app also shifts the seeded dates onto today, so "due in 2 days" and "completed today" stay true whenever the demo is opened.

## Scripts

| Script                            | What it does                                      |
| --------------------------------- | ------------------------------------------------- |
| `npm start`                       | Dev server with live reload                       |
| `npm run build`                   | Production build into `dist/`                     |
| `npm test`                        | Unit tests in watch mode                          |
| `npm run test:coverage`           | Unit tests once, with coverage (must stay ≥ 80%)  |
| `npm run lint` / `lint:fix`       | ESLint, including the architecture boundary rules |
| `npm run format` / `format:check` | Prettier                                          |

## Architecture

Feature-first folders with clean-architecture layers inside each feature. Full details and the decision records (ADRs): **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

```
src/app/
├── core/          app shell, layout, interceptors, i18n, theme; declares ports
├── shared/
│   ├── kernel/    pure TypeScript helpers (no Angular)
│   ├── ui/        presentational components (icon, panel, stat card, charts, skeleton…)
│   └── utils/
├── features/
│   ├── tasks/     domain · data · state · ui · forms · pages  + index.ts (public API)
│   ├── dashboard/ analytics/ team/ settings/
├── mock-backend/  in-memory web API, seed data, localStorage persistence (demo only)
└── app.config.ts, app.routes.ts   composition root
```

```mermaid
flowchart LR
  pages --> state --> domain
  pages --> ui
  state --> data --> domain
  ui --> domain
  data -. implements .-> port[TaskGateway port]
  state -. depends on .-> port
```

Key rules (enforced by `eslint-plugin-boundaries`, see [eslint.config.js](eslint.config.js)):

- `domain/` is pure TypeScript: it imports only other domain code and the pure `shared/kernel`.
- `ui/` components are presentational (inputs/outputs only) and never touch state or data.
- `state/` never imports `HttpClient`; it talks to the `TaskGateway` **port**. `HttpTaskGateway` (production) and `FakeTaskGateway` (tests) are the adapters.
- Features talk to each other only through their `index.ts`. `core` never imports features: it declares ports (`NEW_TASK_ACTION`, `ActivityFeed`, `DemoData`) that features implement (ADR-8).
- No circular dependencies (checked with madge).

## State management and data flow

- **`TaskStore`** (signals): the tasks, filters and derived views (`byStatus`, `counts`, `stats`, `overdueIds`) as `computed` signals. Reads come from `httpResource`; a `linkedSignal` holds the working copy for optimistic updates.
- **Optimistic updates:** create, edit, move and delete change the UI at once, then call the API, and roll back with an error message if the call fails.
- **`SearchStore`** is the single source of truth for the header search (debounced).
- **Caching interceptor:** GET responses are cached for 60 s. Every successful POST/PUT/PATCH/DELETE evicts the cached GETs of that collection (`invalidateFor`), so a reload after a change never shows stale data.
- **Retry and errors:** idempotent requests retry with backoff on network/5xx errors. Errors are mapped to friendly, translated messages.
- **Domain rules:** a task is overdue when its due date is before today (local time) and it is not done; `completedAt` is set when a task enters Done and cleared when it leaves.

## Design fidelity

The UI is a pixel-exact copy of Figma frame `1:617` (component sets `1:555`, `1:572`, `1:593`), extracted with the Figma MCP tools.

- Every value (colour, size, radius, shadow, spacing, font) is a `--tms-*` token. No `!important`, no `::ng-deep`, no selectors on Material's internal classes.
- Icons are the exact emoji characters from Figma's text nodes, stored once as escaped code points in [icons.ts](src/app/shared/ui/icon/icons.ts) and rendered with `<app-icon>`.
- Pages without a Figma frame (Analytics, Team, Tasks list, Settings) reuse Figma-built parts only.
- Proof: [docs/design/fidelity-report.md](docs/design/fidelity-report.md). Spec: [docs/DESIGN.md](docs/DESIGN.md).

## Testing

**1556 tests in 94 files · 99.5% statements · 98.4% branches · 99.3% functions · 99.6% lines.** The 80% threshold is enforced in `angular.json` and CI.

- **Domain:** pure functions (overdue rule, history, aggregates, validators) are tested first and exhaustively.
- **State:** `TaskStore` is tested against `FakeTaskGateway`, including optimistic updates and rollback.
- **Interceptors:** cache, invalidation, retry and error mapping.
- **Components:** behaviour through Angular Testing Library and Material harnesses, including empty, loading and error states, keyboard paths, and English/Arabic translations (Arabic plural forms included).

## Performance

- Lazy-loaded routes, a lazy task dialog, a lazily loaded snackbar, and charts behind `@defer (on viewport)`.
- Zoneless change detection, OnPush everywhere, `track` on every loop, `computed` for derived data.
- Self-hosted fonts and no icon font (the Figma emoji replaced Material Symbols, saving ~4 MB).
- **Initial bundle: 589 kB raw, 156 kB transferred.** The budgets in `angular.json` are set to the measured sizes and explained there: the mock backend (~33 kB) and Angular Material ship in the initial bundle on purpose, so the static demo works without a server.
- Lighthouse (mobile, live demo): performance 91, accessibility 96, best practices 100, SEO 90 (measured before the latest SEO and bundle changes).

## Accessibility and internationalisation

- Full keyboard support, including a keyboard alternative to drag and drop ("Move to" menu), focus-visible rings, and dialogs that trap and restore focus.
- Each page has its own translated title, and focus moves to the main content after navigation.
- Landmarks, headings, ARIA labels on icon buttons, `aria-live` announcements (activity badge, results), and decorative emoji marked `aria-hidden`.
- `prefers-reduced-motion` turns animations off.
- **English and Arabic** with runtime switching. Arabic switches the whole layout to **RTL** through CSS logical properties (`margin-inline`, `border-inline-start`, …); numbers and relative times use `Intl` in the active language.

## CI/CD and deployment

- **CI** ([ci.yml](.github/workflows/ci.yml)) on every push and pull request: **Quality** (lint, format check, tests with coverage) → **Build** (production build + CSP check) → **Deploy** to GitHub Pages.
- **Docker** ([Dockerfile](Dockerfile)): multi-stage build, served by nginx with security headers and a strict Content-Security-Policy ([nginx/default.conf](nginx/default.conf)). CI verifies the CSP matches the built `index.html` ([check-csp.mjs](.github/scripts/check-csp.mjs)).
- Dependabot keeps dependencies up to date.

## Code quality and git workflow

- ESLint (Angular + TypeScript strict rules + architecture boundaries), Prettier, and TypeScript `strict`.
- Husky runs lint-staged on every commit; commitlint enforces **conventional commits** (`feat(tasks): …`, `fix: …`, `docs: …`).
- Features were developed on branches and merged with `--no-ff`, so the history shows each piece of work.
- Design and architecture decisions are documented in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/DESIGN.md](docs/DESIGN.md) and [docs/PLAN.md](docs/PLAN.md).

## Known limitations and trade-offs

These mostly come from the decision to match the Figma file exactly (`docs/DESIGN.md` §9). Measurements are in `docs/design/fidelity-report.md`.

- **Colour contrast.** Five Figma colour pairs are below WCAG AA 4.5:1 for normal text: Medium badge #F57C00 on #FFF3E0, Low badge #388E3C on #FFF3E0, High badge #D32F2F on #FFEBEE, muted meta #757575 on the overdue fill #FFEBEE, and the success delta #388E3C on white. The status orange #FF6F00 used for In Progress counts is also below 4.5:1 on white. They are kept on purpose; the meaning is always also given by text.
- **Chart colours and colour blindness.** The Figma green and orange are hard to tell apart with red-green colour blindness. Every chart mark therefore also shows its name, count and percentage, and each chart has a hidden data table.
- **Emoji rendering.** Icons are the exact characters from Figma's text nodes, drawn by the platform emoji font (`"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"`). They match Figma on macOS. Windows and Linux draw their own emoji designs at the same size and position.
- **Overdue stripe.** The red stripe marks overdue tasks, not High priority, as in Figma. On overdue cards it is the only border (owner decision, `docs/DESIGN.md` §9.2).
- **Mock backend.** There is no real API or authentication; data lives in the browser.
- **GitHub Pages deep links.** Opening a deep link such as `/luftborn-tms/team` directly is served through Pages' `404.html` fallback: the app loads correctly, but the HTTP status is 404. The Docker/nginx build returns 200.
- **Stat-card change lines** ("+N this week") come from `statistics.json`, as provided by the brief; the numbers themselves are computed live.

## Future improvements

- A real backend with authentication, and server-side filtering and paging.
- Playwright end-to-end tests in CI (create → move → delete, Arabic layout).
- Stat-card deltas computed from task history instead of the static API text.
- Optional textures in charts for colour-blind users, and an accessible high-contrast theme.
- Real-time updates (WebSocket) for the activity feed.
