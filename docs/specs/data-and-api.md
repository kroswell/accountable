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

FastAPI provides the JSON API; React uses a typed HTTP client for the frontend. SQLite is the data store. SQLAlchemy Core is used for database access, and no raw SQL is used.

The backend resources are organizations, contacts, deals, activities, pipeline state, dashboard summaries, and timelines.

- Create, update, delete, move, reorder, and follow-up operations persist immediately.
- Invalid input returns HTTP 422.
- Missing records return HTTP 404.
- Blocked deletion or invalid relationship updates return HTTP 409.
- Unexpected server failures return HTTP 500.
- The database is initialized and seeded only when it is new.
- Existing databases are never reseeded automatically.
- Tests use isolated databases and never change runtime data.

The app has these primary commands:

- `npm run dev`: start the backend and frontend.
- `npm run seed`: replace the runtime database with the sample dataset.
- `npm test`: run backend, frontend, and browser test suites.

Opening the API root redirects to the frontend. API ports and database paths can be configured for development and testing.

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
