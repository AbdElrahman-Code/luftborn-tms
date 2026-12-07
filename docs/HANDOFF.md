# Handoff: continue this project with any AI tool or developer

Read this first. It replaces the chat history of the Claude Code session that built the project. Last updated: 2026-12-08.

## 1. What this is

A job-application front-end assignment for Luftborn: a **Task Management System** in **Angular 21**. The brief is in `senior-frontend-test/`. It is built pixel-exact from a Figma design (file `593BAMXq6Te5OJCq2AnHJ0`, frame `1:617`).

- Repo: https://github.com/AbdElrahman-Code/luftborn-tms (branch `main`)
- Live demo: https://abdelrahman-code.github.io/luftborn-tms/
- Stack: Angular 21 (standalone, zoneless, signals, OnPush, `httpResource`), Angular Material, SCSS tokens, Transloco (EN + AR/RTL), `angular-in-memory-web-api` + localStorage as the mock backend, Vitest, ESLint (with `eslint-plugin-boundaries`), Prettier, Husky + lint-staged + commitlint, GitHub Actions (CI + Pages), Docker + nginx.

## 2. Read these, in this order

1. `docs/PLAN.md`: scope, screens, domain rules, decisions.
2. `docs/ARCHITECTURE.md`: layers, folder map, ADRs, dependency rules (enforced by lint).
3. `docs/DESIGN.md`: Figma values. **§9, §9.1 and §9.2 are binding owner decisions** (see section 4).
4. `docs/design/fidelity-report.md`: proof of Figma fidelity (88/88 checks, icon inventory).

## 3. Commands

```powershell
npm ci                    # install (Node 22+)
npx ng serve              # dev server, http://localhost:4200
npm run lint              # ESLint incl. architecture boundary rules
npx prettier --check .    # formatting
npm run test:coverage     # Vitest, must stay >= 80% (currently ~99.6%)
npx ng build              # production build
node .github/scripts/check-csp.mjs   # CSP check against the build (CI runs it)
```

Commits must be **conventional** (`feat(scope): ...`, `fix:`, `docs:`, `chore:`, and so on). commitlint enforces this, with body lines of 100 characters or fewer. Never bypass the hooks (`--no-verify`).

## 4. Owner decisions (do not undo)

- **Pixel-exact Figma.** Emoji icons exactly as in Figma, stored once as escaped code points in `src/app/shared/ui/icon/icons.ts` and rendered with `<app-icon name="...">`. Never type an emoji anywhere else.
- **Figma colours exactly**, even the 5 pairs below WCAG AA. They are documented in the README's "Known limitations".
- **Overdue card:** a 4px red stripe on the inline-start edge only. **No border** on the top, inline-end or bottom edges.
- **The red stripe means overdue**, not High priority.
- **Pages without a Figma frame** (Analytics, Team, Tasks list, Settings) **reuse Figma-built parts and tokens only**: StatCard, the board-column panel, the task-card look. No new colours, sizes, radii or shadows.
- **Clean code rules:** every design value is a `--tms-*` token. No `!important`, no `::ng-deep`, no `.mdc-*` / `.mat-mdc-*` selectors. Use Material's official `mat.*-overrides()` mixins or plain styled elements.
- **Architecture:** features talk to each other only through their `index.ts`. `domain/` is pure TS. `core` declares ports (`NEW_TASK_ACTION`, `ActivityFeed`, `DemoData`) and features implement them (ADR-8). Keep 0 circular dependencies.
- **Charts** are hand-built SVG (no chart library), behind `@defer`.
- **The mock API stays in the production build** on purpose, so the live demo works.
- **Bundle budget:** make real savings, then set the budget to the measured size with a written reason. Don't move bytes around just to beat the number.

## 5. Status

**Done:**
- tasks feature (board with drag-and-drop and a keyboard "Move to" menu, list page, create/edit dialog with custom validators, delete confirm, filters, debounced search);
- dashboard with 4 stat cards, Analytics (doughnut, priority bars, completed per day), Team (stat row, member cards);
- activity drawer with unread badge, Settings (language, reset demo data);
- EN/AR with RTL, caching interceptor with invalidation, retry and error handling, skeleton/empty/error states;
- CI/CD, Docker, GitHub Pages, and the Figma fidelity pass.

**In progress when this file was written** (check `git log` to see what landed):
- **WP-B/C** (on `main`):
  - a `shared/kernel` for `pluralKey` plus a lint rule; StatCard moved to `shared/ui`;
  - merged test helpers (`src/testing`);
  - translated page titles (TitleStrategy), focus to `#main-content` on navigation, the avatar's accessible name;
  - a lazy snackbar, no MatTooltip in the sidebar, lazy seed data, an honest bundle budget, a meta description.
- **WP-D** (worktree branch `worktree-agent-a9c2dc9dece9ef192` under `.claude/worktrees/`, **not merged yet**):
  - activity feed seeded from task timestamps; real stat-card deltas;
  - remove `chart.js`/`ng2-charts`, add a Playwright e2e smoke test (`e2e/`), CI jobs for e2e and Docker, SHA-pinned actions.

  Merge it with `git merge --no-ff worktree-agent-a9c2dc9dece9ef192 -m "chore(merge): activity seed, e2e and CI"`, then run every check.

**Still to do:**
1. Finish or merge WP-B/C and WP-D. Afterwards, delete any `@deprecated` re-exports left in `src/testing`.
2. **README.md:** it's still mostly the stock Angular text. Write it to the brief's outline: overview with screenshots and the live link, tech choices and why, setup and scripts, architecture summary (link the ADRs), state and caching, testing numbers, performance techniques, accessibility and i18n, CI/CD and Docker, known limitations (keep the existing section and add the chart colour/colour-vision note and the per-OS emoji rendering).
3. Re-run Lighthouse on the live site after deploying (target ≥ 90 in every category).
4. A final independent review: lint, tests, build, CSP, e2e, and a browser check at 375/768/1280/1920 in EN and AR.
5. A study guide for the owner's interview (`docs/STUDY-GUIDE.md`): architecture walkthrough, key decisions, and a plain explanation of `isOverdue`, the due-date validator and `invalidateFor` in the cache interceptor, plus likely interview questions with answers.

## 6. Gotchas

- `git push` may hang on a Windows credential prompt. Use `git -c credential.helper= -c "credential.helper=!gh auth git-credential" push`.
- In a git worktree, `node_modules` is a **junction** to the main one. Remove it with `cmd /c rmdir <path>`, never with `rm -rf`, which deletes the real packages.
- Husky may not run inside worktrees, so run lint, prettier and commitlint yourself there.
- Arabic for testing: `localStorage['tms.lang'] = 'ar'`, then reload (there is no `?lang=` parameter).
- The mock API answers after about 400 ms. Caching keeps a GET for 60 s and is invalidated after mutations.
- Free disk space on `C:` is low. Keep caches and scratch files on `D:`.
