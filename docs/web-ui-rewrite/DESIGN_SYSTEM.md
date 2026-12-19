# md3.io Material 3 Migration

Current implementation direction for the RemindME UI rewrite, updated 2026-12-18. This replaces the earlier selective-use and custom-component decisions documented in historical notes.

## Decision

Use the community-maintained `material/react` package from md3.io for every component it provides. Keep the existing Next.js/React app, routes, feature logic, persistence, authentication, APIs, and backend unchanged. Match the Android Compose Material 3 Expressive visual language through the library’s components and theme tokens. Do not build a second control library or recreate a component already provided by md3.io.

The web lockfile currently pins `material@3.19.0`, the latest stable npm release checked for this migration. The `3.20.0-next` line is prerelease and is not being adopted. The package is independent and community maintained, not an official Google release.

Android uses Compose Material 3 `1.5.0` (latest stable checked on 2026-12-18), Compose BOM `2026.12.00`, and Material 3 Adaptive `1.3.0` stable. No prerelease Compose dependency is used.

## Package-backed UI

The current React UI uses md3.io components for the app bar, navigation rail and bar, menus, buttons and split buttons, icon buttons, button groups, cards, text fields, selects, date/time pickers, checkboxes, radio groups, dialogs, tabs, search, badges, snackbars, and loading indicators. Shared app adapters retain existing React event/data contracts while delegating rendering and interaction to these components.

Create forms, settings, search, lists, details, calendar, notifications, templates, empty/error states, and account screens retain their existing route behavior and handlers. Cards and package components supply the visible surfaces and controls. App-owned CSS is limited to page layout, responsive placement, semantic content arrangement, and theme integration around package components.

## Confirmed library gaps and narrow adapters

- `Button` and `IconButton` do not expose an `href` contract compatible with Next.js. Navigation continues to use real Next links/anchors so browser history, open-in-new-tab, and deep links work. Use ordinary link styling and layout.
- The package has no reminder calendar with this app’s month/week/agenda model, selected-day panel, occurrence marks, and existing date actions. That domain calendar remains app logic, with package buttons/cards around it.
- The package `List` renders rows from item declarations. The installed React ListItem declaration has no href prop or slot for a Next.js Link, so using it for the linked results would lose normal browser link behavior. App lists retain semantic `ul`/`li` and real Next links; selectable action rows use package Buttons, while static content surfaces and linked cards use package Cards.
- The package has no passive status/category chip. Those labels are plain semantic text in the web UI; interactive filters use the package `Chip`/`Chips` components. Do not make status text act like a filter or action just to imitate a static chip.
- There is no React icon component set, standalone Avatar, disclosure, browser file picker, or color-picker component matching the app’s needs. Material Symbols are passed through the package’s icon slots; brand images, native `<details>` disclosures, browser file input, and browser color input remain content/platform primitives.
- Master/detail composition, form validation, reminder occurrence logic, and URL state are application behavior, not replacement controls.

These are the only intentional app-owned presentation adapters. If md3.io adds a matching component, replace the adapter after checking its React/Next behavior and feature parity.

## Safety and verification

Do not change Supabase, auth providers/session configuration, server actions, API routes, tables, migrations, deployment workflows, credentials, or production data as part of UI migration. Preserve all existing forms, state, errors, filters, sorting, navigation, loading/empty states, and callbacks.

Type-check and production build verify source integration. They do not prove authenticated persistence or every rendered interaction. The user performs visual/manual checks on the existing `localhost:3020` preview; do not start extra dev servers or write test data to production.

## References

- [md3.io component catalog](https://md3.io/components/)
- [md3.io React setup](https://md3.io/get-started/react/)
- [AndroidX Compose Material 3 release notes](https://developer.android.com/jetpack/androidx/releases/compose-material3)
- [Compose BOM versions](https://developer.android.com/develop/ui/compose/setup-compose-dependencies-and-compiler)
