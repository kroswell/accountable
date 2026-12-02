# Data, persistence, and API

## Data relationships

- One organization has many contacts and many deals.
- One contact may be the main contact for many deals.
- One organization may be linked to a deal.
- One activity may link to one contact and one deal.
- An activity must link to at least one contact or deal.
- Deleting an organization is blocked by linked contacts or deals.
- Deleting a contact clears its deal main-contact and activity links while keeping deals and activities.
- Deleting a deal deletes linked activities.
- Deleting an activity removes that activity only.

## Persistence and API

FastAPI provides the JSON API; React uses a typed HTTP client for the frontend. Postgres on Supabase is the production data store, while tests use isolated SQLite databases. SQLAlchemy Core is used for database access, and no raw SQL is used.

Configuration lives in `.env` (`DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_PUBLISHABLE_KEY`). When both database settings are present, `ACCOUNTABLE_DB_PATH` takes precedence over `DATABASE_URL`, keeping test databases isolated.

The backend resources are organizations, contacts, deals, activities, pipeline state, dashboard summaries, timelines, and global search.

- Every API route verifies the Supabase Auth token on every request and takes the user identity from the verified token, never from the request payload.
- Unauthenticated or invalid-token requests are refused with HTTP 401.
- Each organization, contact, deal, and activity records who added it (`added_by`) and who last changed it (`updated_by`).
- Global search ignores case and behaves the same on SQLite and Postgres.
- Create, update, delete, move, reorder, and follow-up operations persist immediately.
- Invalid input returns HTTP 422.
- Missing records return HTTP 404.
- Blocked deletion or invalid relationship updates return HTTP 409.
- Unexpected server failures return HTTP 500.
- Database migrations run when the web service starts.
- Migration paths resolve from `alembic.ini`, independent of the working directory.
- The database is seeded with sample data only when it is new; existing databases are never reseeded automatically.
- Tests use isolated databases and never change runtime data or contact Supabase.

## Deployment and commands

The app deploys to Render's free plan as one web service described by `render.yaml`:

- FastAPI serves the built frontend and the API at its `onrender.com` address.
- Database migrations run on startup.
- Supabase settings are configured in Render environment variables, not written in `render.yaml`.

The app has these primary commands:

- `npm run dev`: start the backend and frontend.
- `npm run seed`: replace the runtime database with the sample dataset.
- `npm test`: run backend, frontend, and browser test suites.
- `npm run check`: run formatting, linting, complexity, type, secret, coverage, unit, and end-to-end checks.

API ports and database paths can be configured for development and testing.

## Sample data

The initial dataset includes:

- Organizations across at least six industries.
- Contacts in Lead, Qualified, and Customer states.
- Deals in all six stages.
- Won and Lost deals across the latest 12 months.
- Open deals expected to close over coming months.
- Several open deals already late.
- Activities linked to contacts and/or deals.
- Follow-ups due today, soon, overdue, and complete.

The seed is deterministic enough for tests and visual review while remaining realistic. Seed reset replaces only the selected runtime database.
