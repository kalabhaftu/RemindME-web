# Remaining Work

## Current migration checkpoint — 2026-12-18

The route-wide source migration is complete in the current worktree. Active routes now use `material/react` wherever its API matches the required semantics, and app-owned chip-shaped status labels were replaced with semantic text because the library has no passive chip. This source migration does not change backend contracts or user data.

Before handing over the preview:

- The web TypeScript check and isolated production build pass; all 32 routes generate. The web diff has no API, server-action, Supabase, migration, or environment changes.
- `git diff --check` passes. Android `:app:compileDebugKotlin` passes; the stable Compose dependency update compiles, with deprecation warnings for older Material text-field, bottom-sheet, adaptive-info, and Slider APIs.
- The remaining package gaps are listed in `DESIGN_SYSTEM.md`. The current automated suite passed 180/180; this does not prove authenticated browser flows or visual parity. No form was submitted and no production-data write was performed for this pass.
- The user should review Home, Edit Person, and Appearance on the existing `localhost:3020` app using the steps below.

### Manual visual review

1. Open the already-running `http://localhost:3020` tab and reload it to show the current worktree.
2. On Home, review the md3.io app bar and navigation, the three summary Cards, quick-add actions, month calendar and upcoming list. Check both the current split-window width and a narrow mobile width; follow a People, Subscription, Task and Holiday navigation item to make sure the active destination follows the route.
3. Open an existing person, choose Edit, and review the name field, md3.io birthday picker, select controls, notification settings, validation/help text, and save/cancel layout. Do not save changes.
4. Open Settings → Appearance and review the preview, theme mode, five curated color options, custom color input, contrast, motion and navigation choices. Do not change or save preferences for this visual pass.
5. Send screenshots of any mismatched spacing, colors, clipped content, broken controls or console error. No auth/CRUD persistence check is included in this visual pass.

## Manual/runtime evidence still open

- The user must visually review Home, Edit Person, and Appearance in the current preview and report any mismatches.
- Authenticated create/edit, upload, search/filter/sort, notification mark-read, theme persistence, and CRUD round trips are not proven by a build. Do not write test data to production.
- Screen-reader, keyboard-only, zoom, RTL, forced-colors, cross-browser, and adaptive viewport review still require targeted manual verification.
- Any server-side flows blocked by credentials or missing staging data must remain marked unverified.

## Library gaps

Documented in `DESIGN_SYSTEM.md`: Next Link semantics, the reminder-specific calendar, rich link rows beyond `material/react` List’s API, passive status/category chips, disclosure/accordion, and native platform file/color controls. Passive labels are plain semantic text and Settings’ calendar instructions use native disclosure elements. Do not create replacement controls for these without a confirmed library gap.

Historical notes from earlier iterations have been removed from this active checklist; detailed earlier verification remains in `PROGRESS.md` and `FEATURE_PARITY.md`.
