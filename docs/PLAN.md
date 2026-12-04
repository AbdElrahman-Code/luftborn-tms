# Luftborn TMS — Implementation Plan

Decisions locked on 2026-12-04 after a grill session. Each one becomes a short ADR in the README.

## Decisions

| # | Topic | Decision | Why |
|---|---|---|---|
| 1 | Timebox | **3–4 days** | Required items first; bonus only after they pass |
| 2 | Mock backend | **angular-in-memory-web-api** | No second server; GitHub Pages demo works; simulated latency/errors show loading + retry |
| 3 | State | **Own signal stores** (`signal`, `computed`, `httpResource`) | Small domain; zero extra deps; every line explainable |
| 4 | Statistics | **Computed live from tasks**; only `change`/`changeLabel` text from statistics.json | statistics.json (156/89/42/25) contradicts tasks.json (17 tasks) |
| 5 | Tests | **Vitest + Angular Testing Library**, 80% coverage threshold enforced | Angular 21 default; user-centric tests |
| 6 | Drag & drop | **Day 3**, CDK drag-drop on board columns | High impact, keyboard-accessible via CDK |
| 7 | Persistence | **localStorage-backed mock DB** + "Reset demo data" action | Reviewer edits survive refresh |
| 8 | Caching | **60s TTL + invalidate resource on POST/PUT/PATCH/DELETE** (functional interceptor) | No stale lists after mutations |
| 9 | Bonus | **CI (GitHub Actions), GitHub Pages, Docker + compose, EN/AR i18n** | All four, after the required items |
| 10 | Repo | **Public from the start**: github.com/AbdElrahman-Code/luftborn-tms | Visible commit history |
| 11 | i18n | **Transloco from Phase 0**; every label a key; logical CSS only (`margin-inline`, `inset-inline-*`) | RTL becomes almost free; Arabic text + RTL QA at the end |
| 12 | Design | Figma **duplicated to the user's drafts** so the connector can read tokens and layouts | View-only file blocks the Figma connector |

## Design → screens (Figma has one screen; the rest follow its style)

| Nav item | Route | Content |
|---|---|---|
| Dashboard | `/dashboard` | As designed: 4 stat cards, filter bar (status chips + Priority + **Assignee** dropdown + New Task), 3-column board with drag-and-drop |
| Tasks | `/tasks` | Sortable, paginated Material table of all tasks (list view), same filters + search |
| Analytics | `/analytics` | Charts: tasks by status (doughnut), tasks by priority (bar), behind `@defer` |
| Team | `/team` | User list with task counts for each user |
| Calendar | — | Shown but disabled, with a "Coming soon" tooltip (out of scope, said honestly) |
| Settings | `/settings` | Language EN/AR, Reset demo data |
| 🔔 bell | drawer | **Recent activity feed** in a side panel; unread count badge |

The header search filters tasks live everywhere. The design's column counts (42/25/89) are replaced with computed counts.

## Domain rules

- **Overdue** = `dueDate < today (local)` AND `status !== 'done'`. Recomputed client-side; the API's `isOverdue` is ignored.
- **completedAt** is set when status → `done` and cleared when it leaves `done`.
- **Users** = distinct assignees from tasks, served as an in-memory `users` collection.
- **Activity feed** = `ActivityService` logs create/update/delete/status-change, seeded from `createdAt`/`updatedAt`/`completedAt`.

## Schedule

| Day | Work |
|---|---|
| 1 | Scaffold Angular 21 (zoneless, standalone), ESLint/Prettier/Husky/commitlint, Vitest, Transloco, Material theme from Figma tokens; models, in-memory API + localStorage, interceptors (cache, retry, error), `TaskApi` with httpResource + service tests |
| 2 | Shell + lazy routes (dashboard, tasks, users), responsive layout; tasks feature: board/list, create/edit dialog with custom validators, delete confirm, filters, debounced search |
| 3 | Dashboard: stat cards, charts behind `@defer`, activity feed; drag-and-drop; skeletons, empty/error states, animations; a11y pass |
| 4 | Tests up to ≥ 80%, Lighthouse ≥ 90, Arabic + RTL QA, CI, Docker, GitHub Pages, README + ADRs |

## User-written pieces (for the interview)

1. `isOverdue()` rule
2. A custom validator (due date not in the past for new tasks)
3. Cache invalidation policy in the cache interceptor

## Blockers

- `gh auth login` (no GitHub credentials on this machine)
- Duplicated Figma link
