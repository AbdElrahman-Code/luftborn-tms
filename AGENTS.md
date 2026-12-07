# Instructions for AI coding agents

Before changing anything, read [docs/HANDOFF.md](docs/HANDOFF.md). It holds the project status, the owner's binding decisions, the commands, and what is left to do.

Hard rules:

- Never bypass the git hooks (`--no-verify`). Commits are conventional (`feat(scope): ...`).
- Respect the architecture rules in `docs/ARCHITECTURE.md`. `npm run lint` enforces them.
- The UI is a pixel-exact copy of Figma (`docs/DESIGN.md` §9). Use design tokens only: no `!important`, no `::ng-deep`. Icons come only from `src/app/shared/ui/icon/icons.ts`.
- Before saying you're done, run `npm run lint`, `npx prettier --check .`, `npm run test:coverage` and `npx ng build`.
