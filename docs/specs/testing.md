# Testing and acceptance

Backend pytest tests cover CRUD, validation, relationships, deletion rules, stage probabilities, pipeline positions, dashboard calculations, timelines, and seed/reset behavior.

Frontend Vitest tests cover formatting, filtering, sorting, dashboard calculations, probability rules, late deals, follow-up state, timeline ordering, and deletion constraints.

Playwright end-to-end tests start the app against an isolated database and cover:

- Dashboard startup and populated sample data.
- Organization, contact, and deal CRUD, search, sorting, and filtering.
- Detail pages, linked records, timelines, and activity logging.
- Pipeline moves and reordering.
- Follow-up completion and persistence.
- Refresh and application restart persistence.
- Seed reset.
- Theme toggle in light and dark mode, and the choice kept after a reload.
- Desktop layouts and absence of browser console or local API errors.

The product is complete for the current scope when a non-technical user can start it with `npm run dev`, complete the main CRM workflows in a real browser, refresh and restart without losing changes, reset to sample data, and verify every exercised page without console or API errors.
