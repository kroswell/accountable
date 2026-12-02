# Plan: sign-in, search and a user menu

## Files that change

Files are grouped by part so each part can be built without two agents editing the same file.

### Part 1: Database, migrations, and Render deployment

- `pyproject.toml`, `uv.lock`: add `psycopg[binary]` (Postgres driver for SQLAlchemy Core), `alembic` (startup schema migrations), and `pyjwt[crypto]` (local JWT verification).
- `alembic.ini`, `backend/alembic/`: Alembic setup and initial migration creating tables with `added_by` and `updated_by` columns.
- `backend/app/config.py`: read `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `ACCOUNTABLE_TEST_AUTH` from environment variables; keep `ACCOUNTABLE_DB_PATH` for SQLite tests.
- `backend/app/db.py`: support both Postgres (`DATABASE_URL`) and SQLite (`ACCOUNTABLE_DB_PATH`) engines; add `added_by` and `updated_by` (`String(320)`, nullable=False) to `organizations`, `contacts`, `deals`, and `activities`.
- `backend/app/seed.py`: populate `added_by` and `updated_by` with `"Sample data"` when seeding an empty database.
- `render.yaml`: Render free-plan web service definition building the frontend and starting FastAPI on `$PORT`, with Supabase variables left unset for Render dashboard configuration.

### Part 2: Backend auth, attribution, search, and static serving

- `backend/app/auth.py`: verify Supabase Auth JWTs using JWKS (`SUPABASE_URL/auth/v1/.well-known/jwks.json`) with in-memory caching, or verify deterministic test tokens when `ACCOUNTABLE_TEST_AUTH=1`; extract user display identity (`user_metadata.full_name` with fallback to `email`).
- `backend/app/main.py`: run Alembic migrations on startup before seeding; expose `/api/health` and public `/api/config` (`supabaseUrl`, `supabasePublishableKey`, `testAuthEnabled`); serve `frontend/dist` at `/` with SPA fallback when present.
- `backend/app/schemas.py`: include `added_by` and `updated_by` in response models and define search result response schemas.
- `backend/app/api.py`: enforce the auth dependency on every CRM route (HTTP 401 when missing/invalid); set `added_by` on create and `updated_by` on create/update from the verified token; add `GET /api/search?q=...` using SQLAlchemy `ilike` (case-insensitive on both SQLite and Postgres) returning grouped matches for organizations, contacts, and deals.

### Part 3: Frontend auth, API client, and sign-in screen

- `frontend/package.json`, `package-lock.json`: add `@supabase/supabase-js` for email/password sign-in and session management.
- `frontend/src/auth/supabase.ts`: fetch `/api/config`, initialize Supabase client (or offline test-auth session store when `testAuthEnabled` is true), and provide `signIn`, `signOut`, `getAccessToken`, and current user identity/initials helpers.
- `frontend/src/auth/SignInPage.tsx`: branded email/password sign-in page (no sign-up link, no password reset, inline error messages).
- `frontend/src/api/client.ts`: attach `Authorization: Bearer <token>` to every request, clear session on HTTP 401, add `added_by` / `updated_by` fields to record types, and add `searchRecords(query)`.

### Part 4: Frontend audit attribution views

- `frontend/src/features/shared/RecordPages.tsx`: add `Added by` column to organization, contact, and deal tables; show `Added by` and `Last changed by` on record detail pages; show `Added by` on activity timeline items.

### Part 5: Frontend global top-bar search

- `frontend/src/components/ui/GlobalSearch.tsx`: top-bar search input with debounced query, entity-grouped dropdown (`Organizations`, `Contacts`, `Deals`), empty-state message, keyboard navigation, and click-to-open detail page.

### Part 6: Frontend user menu, theme system, and app shell

- `frontend/src/theme/theme.ts`: extend theme type to `"light" | "dark" | "system"` and resolve effective `"light" | "dark"` via `prefers-color-scheme`.
- `frontend/src/theme/useTheme.ts`: apply resolved theme to `document.documentElement.dataset.theme`, listen to `matchMedia("(prefers-color-scheme: dark)")` when set to `"system"`, and persist selection in `localStorage`.
- `frontend/src/components/ui/UserMenu.tsx`: initials button in the top bar opening a menu with `Light`, `Dark`, and `System` theme options and `Sign out`.
- `frontend/src/components/ui/ThemeToggle.tsx`: remove standalone theme toggle file.
- `frontend/src/App.tsx`: gate all routes behind signed-in state (showing `SignInPage` when signed out), place `GlobalSearch` and `UserMenu` in the top bar.
- `frontend/src/styles/global.css`: styles for `SignInPage`, `GlobalSearch` dropdown, and `UserMenu` popover using existing theme tokens.

### Part 7: Tests and documentation

- `backend/tests/conftest.py`, `backend/tests/test_auth.py`, `backend/tests/test_search.py`, `backend/tests/test_api_resources.py`, `backend/tests/test_schema.py`, `backend/tests/test_seed.py`, `backend/tests/test_main.py`
- `frontend/src/theme/theme.test.ts`, `frontend/src/api/client.test.ts`, `frontend/src/app.test.tsx`, `frontend/src/components/ui/GlobalSearch.test.tsx`
- `playwright.config.ts`, `e2e/auth.spec.ts`, `e2e/search.spec.ts`, `e2e/theme.spec.ts`, `e2e/smoke.spec.ts`
- `docs/STATUS.md`

## Order of work

1. **Phase 1 — Sign-in and the database**
   - Build Part 1 (Postgres/SQLite config, `added_by`/`updated_by` columns, Alembic migrations, seed defaults, `render.yaml`).
   - Build Part 2 (JWT verification, `/api/config`, route auth guard, attribution stamping, static `frontend/dist` serving, and `/api/search`).
   - Build Part 3 (Supabase client/test-auth adapter, `SignInPage`, `Authorization` header injection in `client.ts`).
   - Build Part 4 (`Added by` in tables/timelines and `Added by` / `Last changed by` on detail pages).
   - Add and run backend/frontend unit tests for auth, attribution, and migrations.

2. **Phase 2 — Search**
   - Build Part 5 (`GlobalSearch` component in the top bar).
   - Add and run unit tests for `/api/search` and `GlobalSearch`.

3. **Phase 3 — User menu and verification**
   - Build Part 6 (`Light` / `Dark` / `System` theme support, `UserMenu`, `App.tsx` integration, and CSS).
   - Build Part 7 (Playwright E2E tests using `ACCOUNTABLE_TEST_AUTH=1` and isolated SQLite).
   - Run `npm run check` offline, then verify the built app locally against real Supabase Postgres and Supabase Auth.
   - Update `docs/STATUS.md`.

## Risks

- **SQLite vs. Postgres differences**: `Numeric`, `DateTime`, and `ilike` behavior can differ subtly between SQLite and Postgres; migrations and queries must use portable SQLAlchemy Core types and avoid SQLite-only syntax.
- **JWKS availability / key rotation**: Supabase Auth signs tokens with project keys; caching JWKS in memory with a refresh on unknown `kid` avoids per-request network calls while handling key rotation.
- **Offline test isolation**: Tests must never read `.env` Supabase credentials or hit the network; `ACCOUNTABLE_TEST_AUTH=1` must only be active when explicitly enabled for local E2E/`ui-check` runs, never in production.
- **Render free-plan cold starts and startup migrations**: Running Alembic migrations in FastAPI `lifespan` must be idempotent and fast so Render health checks do not time out.
- **Unit test speed (< 1s)**: Tests must avoid slow crypto key generation on every test case (generate test keys once per module/session) and avoid network calls.

## Proof

### Backend unit and integration tests (`pytest`)

- `backend/tests/test_auth.py`:
  - Missing or malformed `Authorization` header returns HTTP 401 on all CRM routes.
  - Valid token (with `full_name` in metadata, and fallback to `email` when absent) succeeds and stamps `added_by` / `updated_by` from the token, ignoring any user fields sent in the request body.
- `backend/tests/test_search.py`:
  - `GET /api/search` matches organizations, contacts, and deals by partial name regardless of case and returns grouped results.
- `backend/tests/test_schema.py`, `backend/tests/test_seed.py`, `backend/tests/test_api_resources.py`, `backend/tests/test_main.py`:
  - Migrations apply cleanly to a fresh SQLite database; initial seed populates `"Sample data"` attribution; existing CRUD/pipeline/dashboard/timeline tests pass with auth headers.

### Frontend unit tests (`vitest`)

- `frontend/src/theme/theme.test.ts`:
  - `Light`, `Dark`, and `System` parsing, `prefers-color-scheme` resolution, and `localStorage` persistence.
- `frontend/src/api/client.test.ts`:
  - Bearer token attached to requests; HTTP 401 triggers sign-out callback; `searchRecords` hits `/api/search`.
- `frontend/src/components/ui/GlobalSearch.test.tsx`:
  - Renders entity-grouped matches and navigates to the selected record's detail route.
- `frontend/src/app.test.tsx`:
  - Renders `SignInPage` when signed out; renders top bar with `GlobalSearch` and `UserMenu` initials when signed in.

### End-to-end tests (`playwright`)

- `e2e/auth.spec.ts`:
  - Signed out, every route shows the sign-in screen and direct API calls return HTTP 401.
  - Signing in (via offline test auth without real passwords or Supabase) grants access; signing out returns to the sign-in screen.
- `e2e/search.spec.ts`:
  - Top-bar search finds an organization, contact, and deal by partial name in mixed case and opens each detail page.
- `e2e/theme.spec.ts`:
  - User menu switches between `Light`, `Dark`, and `System`; selection persists across reload and `System` follows emulated color scheme.
- `e2e/smoke.spec.ts`:
  - Existing CRM workflows pass signed in, and `Added by` / `Last changed by` appear on list views, detail pages, and activities.

### Final verification

- `npm run check` passes offline with and without `.env` Supabase settings.
- Built frontend served by FastAPI runs locally against Supabase Postgres and Supabase Auth, completing sign-in, record creation with attribution, global search, and user menu actions.
