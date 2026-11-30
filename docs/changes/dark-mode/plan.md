# Plan: dark mode

Source material: `intent.md` and `../../spec.md`. Frontend only. The backend, database, and API do not change.

## Files that change

Frontend, new:

- `frontend/src/styles/tokens.css`: every color, as CSS custom properties. Light values are the current values. `[data-theme="dark"]` holds the dark values.
- `frontend/src/theme/theme.ts`: pure functions. Parse a stored value (anything other than `dark` means light), and return the next theme.
- `frontend/src/theme/useTheme.ts`: reads the stored choice, sets `data-theme` on `<html>`, writes the choice to local storage. Catches storage errors and falls back to light.
- `frontend/src/components/ui/ThemeToggle.tsx`: the toggle button, with an accessible label that names the mode it switches to.
- `frontend/src/theme/theme.test.ts`, `frontend/src/theme/contrast.test.ts`: unit tests (see Proof).
- `e2e/theme.spec.ts`: end-to-end test and screenshots.

Frontend, changed:

- `frontend/index.html`: a small inline script that sets `data-theme` before first paint, so there is no flash of light mode.
- `frontend/src/styles/global.css`: replace the roughly 100 hex literals with `var(--token)` references. Remove the hard-coded `:root` colors.
- `frontend/src/main.tsx`: add `ThemeToggle` to the top bar, next to the navigation. Call `useTheme` once at the root.
- `frontend/src/features/dashboard/DashboardPage.tsx`: about 14 hex literals (stage tints, chart grid, ticks, line, stage borders). Chart colors come from tokens.
- `frontend/src/features/pipeline/PipelinePage.tsx`: about 7 hex literals (stage colors, card and column accents). Stage colors come from tokens.
- `frontend/src/features/shared/RecordPages.tsx`: the one literal in `DealCreateDialog` or the shared error panel, if any. Dialogs and messages read the same tokens.
- `frontend/src/app.test.tsx`: the existing shell test covers the toggle appearing in the top bar.
- `playwright.config.ts`: only if the new spec needs a longer timeout for screenshots. Not expected.
- `docs/STATUS.md`: record the dark mode work and its status when done.

Not changed: `backend/**`, `scripts/**`, `package.json` (no new dependencies), `.gitignore` (screenshots live in `docs/changes/dark-mode/`, which is tracked). `README.md` stays unchanged, per the MVP plan, unless the review asks for it.

Screenshots (new, under `docs/changes/dark-mode/`): dashboard and pipeline, in light and dark. Written by `e2e/theme.spec.ts`.

## Order of work

Phase 1: Tokens, no visible change.

1. Add `tokens.css` with the light values copied exactly from the current CSS.
2. Replace the literals in `global.css` with tokens.
3. Capture light-mode baseline screenshots of every page before the refactor is finished, so light mode can be compared later. Capture them before step 2 if possible.

Phase 2: Theme state and toggle. 4. Write `theme.ts` and its unit tests first. 5. Write `useTheme.ts` and `ThemeToggle.tsx`. Add the toggle to the top bar. 6. Add the pre-paint script to `index.html`.

Phase 3: Feature colors. 7. Move Dashboard colors to tokens, including Recharts props. Move Pipeline stage colors to tokens. Check the dialog and error panel.

Phase 4: Dark palette. 8. Fill in the dark token values. Run the contrast unit test until every text and UI pair passes WCAG AA. 9. Compare light screenshots with the baseline from step 3. They must match.

Phase 5: Proof and close-out. 10. Write `e2e/theme.spec.ts`. Save the four screenshots to `docs/changes/dark-mode/`. 11. Update `docs/STATUS.md`. 12. Run `npm run check`. Fix failures.

Dependencies: step 1 before 2, 4, and 7. Step 3 before 9. Steps 4 to 6 are independent of 7, but both must finish before step 10.

## Risks

- Light mode changes by accident during the refactor. Mitigation: values copied exactly, baseline screenshots (step 3), and a pixel comparison after step 9.
- Recharts props (stroke, fill, tick colors) may not resolve `var(--token)` in SVG attributes. Mitigation: pass token values through the `style` prop, or read computed token values at render. Check in step 7 with a screenshot.
- Flash of light mode on load for dark-mode users. Mitigation: pre-paint script in `index.html`.
- Local storage unavailable (private browsing or blocked storage). Mitigation: catch the error, keep the in-memory theme for the session, and log a clear message. Do not fail the page.
- Contrast misses in dark mode. Sea Green and Marigold are too bright for small text on dark backgrounds, so they need lighter variants. Mitigation: separate text and surface tokens, and the contrast test.
- Brand guidance says black panels on `#04232E`. Panel separation may be weak. Mitigation: check the dark screenshots. If separation is poor, raise it with the user rather than changing the brand value.
- Stage tints (`#DFF7EF` and similar) are light backgrounds. Their dark counterparts must keep their text readable.
- Screenshot tests can be flaky while charts animate. Mitigation: disable chart animation in the test or wait for the chart to settle.
- Repo growth from screenshots. Mitigation: keep to the four required images, compressed PNG.
- The intent says spec.md stays unchanged. spec.md was already updated for this change, so the intent's "Not in this change" line should be corrected.

## Proof

Unit tests (Vitest):

- `theme.test.ts`: a stored value of `dark` resolves to dark. Any other value, including missing, empty, and unknown strings, resolves to light. Toggling flips the mode in both directions.
- `contrast.test.ts`: reads `tokens.css`, parses the light and dark values, and checks that body text on its surface is at least 4.5:1 and that large text and UI components are at least 3:1, in both modes. Covers the Sea Green and Marigold text cases.
- `app.test.tsx`: the toggle is in the top bar and has an accessible name that changes with the mode. Clicking it sets `data-theme` on `<html>`.
- Existing Dashboard and Pipeline tests keep passing unchanged. They show that color changes did not break behavior.

End-to-end tests (Playwright, `e2e/theme.spec.ts`):

- A new browser with no stored choice opens in light mode.
- The toggle switches the mode on the dashboard, organizations, contacts, deals, and pipeline pages. A record detail page is included.
- The chosen mode survives a reload and an application restart (new browser context with the same storage state).
- An open dialog (add deal) and the confirmation feedback follow the mode.
- The dashboard and pipeline are saved as screenshots in both modes to `docs/changes/dark-mode/`.
- No console errors or failed API calls in either mode.

Regression and quality gates:

- Light-mode screenshots match the baseline from step 3.
- `npm run check` passes (success criterion 1).
