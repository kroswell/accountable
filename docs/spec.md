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

## Area specifications

- [Brand and theme](specs/brand-and-theme.md): colors, typography, layout, and light/dark mode.
- [Global behavior](specs/global-behavior.md): tables, forms, feedback, accessibility, and interaction.
- [Dashboard](specs/dashboard.md): metrics, charts, recent activity, and follow-up tasks.
- [Organizations](specs/organizations.md): fields, table, detail page, and deletion rules.
- [Contacts](specs/contacts.md): fields, table, status filters, detail page, and deletion rules.
- [Deals](specs/deals.md): fields, stages, probability rules, table, detail page, and deletion rules.
- [Pipeline](specs/pipeline.md): six-column board, totals, drag-and-drop, and keyboard/menu controls.
- [Activities](specs/activities.md): fields, linking rules, editing/deletion, and timelines.
- [Data, persistence, and API](specs/data-and-api.md): relationships, database, FastAPI routes, commands, and sample data.
- [Testing and acceptance](specs/testing.md): pytest, Vitest, Playwright, and acceptance criteria.
