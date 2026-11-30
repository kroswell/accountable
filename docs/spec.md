# Accountable Product Specification

## Problem and purpose

A small business often keeps customers, contacts, sales pipelines, activity history, and next actions across spreadsheets, inboxes, and people's memories. There is no immediate view of which organizations and people a business works with, what deals are open, what happened last, or what needs attention next.

Accountable is a private, local sales CRM for one salesperson. It presents everyday CRM work in five areas: a sales dashboard, organizations, contacts, deals, a pipeline board, and activities/follow-ups. It is designed as the foundation of a future Business OS with ERP, but the current product remains a desktop CRM with no sign-in or multi-user sharing.

## Product scope

### Current product

- One salesperson uses Accountable on their own computer.
- The app runs locally, works offline after setup, and persists data in SQLite.
- Accountable starts with realistic sample data.
- US dollars are the only currency.
- There are no user accounts, audit attribution, mobile layout, integrations, tags, custom fields, configurable pipeline stages, import/export, or reports beyond the dashboard.

### Future direction

Accountable is a CRM that may grow into a broader Business OS. Sign-in, shared databases, ERP capabilities, external integrations, deployment, and other users are not part of the current product.

## Brand and layout

The app has a light mode, which is the default, and a dark mode. Both are designed for laptop and desktop screens, with a minimum supported width of 1024 px.

- Light mode base surface: `#F0F4F5`; panels: white.
- Dark mode base surface: `#04232E`; panels: black.
- Ink on light backgrounds: Midnight `#073B4C`. Ink on dark backgrounds: Sea Mist `#CDD8DB`.
- Actions and positive values: Sea Green `#06D6A0`.
- Secondary emphasis: Marigold `#FFC145`.
- Risk and overdue state: Raspberry `#EF476F`.
- Supporting categories: Coral `#F78C6B`, Cerulean `#118AB2`, and the remaining brand colors.
- Brand fonts are Instrument Sans, Instrument Serif, and JetBrains Mono, with local assets or offline fallbacks.
- Panels are rounded and separated by surface contrast and spacing rather than decorative borders or gradients.
- Status and risk meaning must not rely on color alone.

The primary navigation is a compact horizontal top bar for Dashboard, Organizations, Contacts, Deals, and Pipeline. The top bar also holds the theme toggle, on every page. The Dashboard uses the mockup 2 “Sales cockpit” composition: a wide Midnight open-expected-revenue panel, a 2x2 metric grid, a 12-month won-revenue chart, a pipeline funnel, recent activity, and follow-up tasks.

### Theme

Light mode is the default. A theme toggle in the top bar switches between light and dark mode on every page and in every section.

- The toggle switches the whole app, including charts, dialogs, and messages.
- The choice is kept in the browser's local storage. It is remembered after a reload and on later visits, per browser. It is not saved in the database or sent to the API.
- Light mode looks the same as it did before dark mode was added.
- All colors are theme tokens defined in one place. Components do not set their own color overrides.
- In dark mode, Sea Green and Marigold are lightened for headings and body copy. In light mode, they are darkened for the same use.
- Text meets WCAG AA in both modes: at least 4.5:1 for body text, and at least 3:1 for large text and UI components.
- Status and risk still use text as well as color.

## Global behavior

### Tables

Organizations, contacts, and deals use searchable, sortable tables.

- Tables provide search, click-to-sort column headings, add actions, and edit/delete actions on each row.
- Organizations search name, website, and industry.
- Contacts search name, email, phone, and organization name.
- Deals search name, organization name, and main-contact name.
- Empty search results provide a clear-search action.
- Default record sorting is name ascending.
- Edit forms are prefilled. Closing an unsaved form does not persist changes.
- Delete actions require confirmation and explain linked-record consequences.
- Required fields have inline validation, and dates and numbers use local browser input before ISO storage.

### Forms and feedback

Forms open in modal dialogs for add and edit actions. Record-detail pages use full-page layouts. Create, update, delete, stage move, follow-up completion, and reset actions show concise confirmation feedback. Submit labels identify the action being performed.

## Dashboard

The Dashboard is the default route.

### Metrics

- Open pipeline is the total value of deals in New, Qualified, Proposal, and Negotiation.
- Open expected revenue is the sum of each open deal's value multiplied by its close probability.
- Won this month is won revenue and won-deal count for deals closed in the local calendar month.
- Late deals are open deals whose expected close date is before today.
- Pending follow-ups are grouped into overdue and upcoming tasks.

### Visualizations and activity

- The won-revenue chart covers the latest 12 local calendar months and includes zero-value months.
- The pipeline funnel summarizes open deals through the fixed stages.
- Chart values remain available through labels or tooltips.
- Recent activity shows the latest 10 activity records and deal stage changes, newest first.
- A stage change is shown once in recent activity and once in the deal timeline.
- Clicking available activity links opens the related deal or contact.

### Follow-ups

Overdue follow-ups have a date before today; follow-ups due today are upcoming. Overdue entries are oldest first and upcoming entries are soonest first. Each entry shows the description, linked records, and date. Marking a follow-up done removes it from the Dashboard but keeps it in the activity timeline with a Done state.

## Organizations

Organization fields are:

- Name: required
- Website: optional
- Industry: optional
- Notes: optional

Organization table columns are name, industry, contact count, deal count, and actions.

An organization detail page shows the organization, linked contacts, and linked deals. An organization cannot be deleted while contacts or deals remain linked. The confirmation lists the blockers and requires the user to delete or reassign those records first.

## Contacts

Contact fields are:

- Name: required
- Email: optional
- Phone: optional
- Job title: optional
- Organization: optional
- Status: required: Lead, Qualified, or Customer

The contact table includes name, status, organization, email, phone, and actions. It provides All, Lead, Qualified, and Customer status filters.

A contact detail page shows the contact, linked organization, linked deals, and a newest-first activity timeline. Activities can be logged for the contact.

Deleting a contact keeps its linked deals and activities. It clears the contact link on activities and the main-contact link on deals. The organization relationship remains unchanged. Deleting a contact also requires confirmation that states these effects.

## Deals

Deal fields are:

- Name: required
- Organization: required
- Main contact: optional
- Stage: required
- Value: required, in US dollars
- Probability: optional, from 0 to 100 percent
- Expected close date: optional
- Actual close date: optional

The fixed stages are New, Qualified, Proposal, Negotiation, Won, and Lost.

The usual probability for each stage is:

| Stage       | Default probability |
| ----------- | ------------------: |
| New         |                 10% |
| Qualified   |                 25% |
| Proposal    |                 50% |
| Negotiation |                 75% |
| Won         |                100% |
| Lost        |                  0% |

If a probability is omitted when creating a deal, the stage default is used. A supplied probability is manual and remains unchanged until a stage change. A stage change replaces a stage-derived probability with the target stage default and preserves a manual probability. Ordinary deal edits do not change probability source or value.

The deal table includes name, organization, main contact, stage, value, probability, close date, and actions. Open deals with an expected close date before today are visually marked late.

A deal detail page shows deal fields, organization, main contact, and a newest-first timeline containing activities and stage-change entries. Deleting a deal deletes the deal and all activities linked only or both to that deal. The confirmation states the number of activities that will be deleted.

## Pipeline

The Pipeline is a six-column board in fixed stage order: New, Qualified, Proposal, Negotiation, Won, and Lost.

- The board is horizontally scrollable below 1024 px or whenever it exceeds the viewport.
- Each column shows the deal count, total value, and expected revenue.
- The board header shows open-deal value and open expected revenue.
- Won and Lost cards remain in their columns and contribute to column totals but not open-board totals.
- Cards show deal name, organization, value, probability, and late state.
- Dragging a card between stages changes the stage and applies or preserves probability according to the deal rules.
- Dragging within a column persists the exact dropped position.
- Each column has an Add deal action that opens the form with that stage preselected.
- A keyboard or menu-based move/reorder control provides the same stage and position operations as pointer dragging.

Card moves and reorders persist immediately. The UI applies the verified server state and rolls back or refetches after a failed move.

## Activities

Activity fields are:

- Type: Note, Call, or Email
- Description: required
- Happened at: required local date/time
- Follow-up date: optional local date
- Done: required internally, default false
- Contact: optional
- Deal: optional

An activity must relate to at least one contact or deal and may relate to both. Contact and deal detail pages provide Add activity actions; launching from a contact or deal preselects that record.

Activity edit and delete are available. Editing can change or remove one of the links only if at least one valid link remains. Deleting an activity removes follow-up visibility. A stage-change entry is generated by the system and is read-only.

Timelines are newest first. A contact timeline includes directly linked activities. A deal timeline includes directly linked activities and stage-change entries. Completed follow-ups remain visible with a Done state; pending follow-ups show due or overdue state.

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

## Accessibility and interaction

- Interactive elements have visible keyboard focus.
- Forms, tables, dialogs, and chart summaries have usable labels and text alternatives.
- Native buttons and form semantics take priority over custom controls.
- Drag-and-drop has keyboard and menu alternatives.
- Dialog focus is contained and restored to the invoking control.
- Meaningful status includes text as well as color.
- Reduced-motion preferences are respected.

## Testing and acceptance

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
