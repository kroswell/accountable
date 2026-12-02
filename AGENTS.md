# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- Read `docs/spec.md` first for a summary of the whole product and an index of area specs, then read only the area files in `docs/specs/` that the current change touches. Keep `docs/spec.md` and the area files that a change affects up to date in the same change.
- Read `docs/STANDARDS.md` for repository development and testing standards.
- Each change has a folder at `docs/changes/<branch name>/`, containing `intent.md` and `plan.md`.
- Read only the current change's folder under `docs/changes/`. Do not read other change folders.
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Deploy

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md`.

## Testing

Run `npm test` before completing a change. It runs the backend pytest suite, frontend Vitest suite, and Playwright end-to-end tests in sequence, and exits nonzero if any suite fails. End-to-end tests start their own app processes; do not rely on an already-running development server.

Run `npm run check` before completing a change. It runs formatting, linting, complexity, type, secret, coverage, unit, and end-to-end checks. `npm run check:quick` runs the same checks without Playwright, and `npm run format` fixes supported formatting.
