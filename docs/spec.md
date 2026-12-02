# Accountable Product Specification

## Problem and purpose

A small business often keeps customers, contacts, sales pipelines, activity history, and next actions across spreadsheets, inboxes, and people's memories. There is no immediate view of which organizations and people a business works with, what deals are open, what happened last, or what needs attention next.

Accountable is a shared web sales CRM for a small team. It presents everyday CRM work in five areas: a sales dashboard, organizations, contacts, deals, a pipeline board, and activities/follow-ups, along with sign-in, global search, and a user menu. It is designed as the foundation of a future Business OS with ERP, while keeping the current scope focused on a shared team CRM.

## Product scope

### Current product

- A small team shares one Accountable instance on the web, deployed as a single web service.
- Everyone signs in with email and password via Supabase Auth and works on the same organizations, contacts, deals, and activities.
- Data persists in Postgres on Supabase (via SQLAlchemy Core), while automated tests run offline against isolated SQLite databases.
- Accountable starts with realistic sample data.
- US dollars are the only currency.
- Each organization, contact, deal, and activity records who added it and who last changed it.
- A global search box in the top bar finds organizations, contacts, and deals.
- There are no roles or permissions (everyone can do everything), self-service sign-up, password reset, magic links, OAuth sign-in, mobile layout, integrations, tags, custom fields, configurable pipeline stages, import/export, or reports beyond the dashboard.

### Future direction

Accountable is a CRM that may grow into a broader Business OS. Roles and permissions, ERP capabilities, and external integrations are not part of the current product.

## Area specifications

- [Sign-in, user menu, and search](specs/auth-and-navigation.md): authentication, user initials menu, and global top-bar search.
- [Brand and theme](specs/brand-and-theme.md): colors, typography, layout, and light/dark/system mode.
- [Global behavior](specs/global-behavior.md): tables, forms, feedback, accessibility, and interaction.
- [Dashboard](specs/dashboard.md): metrics, charts, recent activity, and follow-up tasks.
- [Organizations](specs/organizations.md): fields, table, detail page, attribution, and deletion rules.
- [Contacts](specs/contacts.md): fields, table, status filters, detail page, attribution, and deletion rules.
- [Deals](specs/deals.md): fields, stages, probability rules, table, detail page, attribution, and deletion rules.
- [Pipeline](specs/pipeline.md): six-column board, totals, drag-and-drop, and keyboard/menu controls.
- [Activities](specs/activities.md): fields, linking rules, attribution, editing/deletion, and timelines.
- [Data, persistence, and API](specs/data-and-api.md): relationships, Postgres/SQLite persistence, auth enforcement, Render deployment, commands, and sample data.
- [Testing and acceptance](specs/testing.md): pytest, Vitest, Playwright, offline test auth, and acceptance criteria.
