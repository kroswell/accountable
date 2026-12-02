# Sign-in, user menu, and search

## Sign-in

Accountable requires sign-in via Supabase Auth using an email address and password.

- Signed out, every route shows the sign-in screen instead of CRM content.
- There is no sign-up page, password reset, magic link, or Google sign-in. Team members are added in the Supabase dashboard.
- The browser holds only `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`.
- The sign-in screen uses standard Accountable surfaces, Midnight/Sea Mist ink, Instrument Sans typography, and a Sea Green primary submit button, with plain business English labels and inline error feedback.

## User identity and menu

Once signed in, the top bar displays a user menu button showing the current user's initials.

- Display identity uses the user's full name from Supabase user metadata when present, and falls back to their email address.
- Initials are derived from the display identity.
- Opening the user menu provides:
  - **Theme**: `Light`, `Dark`, or `System`.
  - **Sign out**: ends the Supabase session and returns to the sign-in screen.

## Global search

The top bar includes a search box on every signed-in page to quickly locate any organization, contact, or deal.

- Search matches by part of a record's name, ignoring case, with identical behavior on SQLite and Postgres.
- Results appear in an entity-grouped dropdown (Organizations, Contacts, Deals).
- Selecting a match navigates directly to that record's detail page.
