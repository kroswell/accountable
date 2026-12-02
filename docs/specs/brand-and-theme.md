# Brand and layout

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

The primary navigation is a compact horizontal top bar for Dashboard, Organizations, Contacts, Deals, and Pipeline. The top bar also holds the global search box and the user initials menu on every signed-in page. The Dashboard uses the mockup 2 “Sales cockpit” composition: a wide Midnight open-expected-revenue panel, a 2x2 metric grid, a 12-month won-revenue chart, a pipeline funnel, recent activity, and follow-up tasks.

## Theme

Light mode is the default. The user menu in the top bar offers `Light`, `Dark`, and `System` theme options on every page.

- `System` follows the device's `prefers-color-scheme` setting and updates when the device setting changes.
- The selection switches the whole app, including charts, dialogs, and messages.
- The choice is kept in the browser's local storage. It is remembered after a reload and on later visits, per browser. It is not saved in the database or sent to the API.
- Light mode looks the same as it did before dark mode was added.
- All colors are theme tokens defined in one place. Components do not set their own color overrides.
- In dark mode, Sea Green and Marigold are lightened for headings and body copy. In light mode, they are darkened for the same use.
- Text meets WCAG AA in both modes: at least 4.5:1 for body text, and at least 3:1 for large text and UI components.
- Status and risk still use text as well as color.
