# Testing and acceptance

All tests run offline without touching Supabase, with or without Supabase settings in `.env`, and CI requires no secrets. Every unit test runs in under one second on a developer machine.

Backend pytest tests cover auth token verification, audit attribution, case-insensitive search, CRUD, validation, relationships, deletion rules, stage probabilities, pipeline positions, dashboard calculations, timelines, and seed/reset behavior.

Frontend Vitest tests cover formatting, filtering, sorting, dashboard calculations, probability rules, late deals, follow-up state, timeline ordering, deletion constraints, and theme/user-menu state.

Playwright end-to-end tests and `ui-check` start the app against an isolated SQLite database, sign in without anyone's real password and without contacting Supabase, and cover:

- Signed-out behavior: every page shows the sign-in screen and every API route refuses.
- Sign-in, user initials menu, and sign-out.
- Dashboard startup and populated sample data.
- Organization, contact, and deal CRUD, search, sorting, filtering, and `Added by` / `Last changed by` attribution.
- Global top-bar search finding organizations, contacts, and deals by partial name in any case and navigating to the detail page.
- Detail pages, linked records, timelines, and activity logging with attribution.
- Pipeline moves and reordering.
- Follow-up completion and persistence.
- Refresh and application restart persistence.
- Seed reset.
- User menu theme selection (`Light`, `Dark`, and `System` following the device's setting), and the choice kept after a reload.
- Desktop layouts and absence of browser console or local API errors.

The product is complete for this scope when `npm run check` passes offline without touching Supabase and the built app runs locally the same way Render runs it, signed in against Supabase.
