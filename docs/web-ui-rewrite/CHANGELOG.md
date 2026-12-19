# Rewrite Changelog

Source milestones on preview; these entries do not establish verified flows.

## 2026-12-04
- Updated docs to snapshot d3530cc and separate source wiring from runtime evidence.
- Added implementation plan, design-system inventory, interaction matrix, progress/remaining/issues, test and performance plans.
- Recorded M3E, authenticated flow, accessibility, browser and performance work as incomplete/unverified.
- Selected native semantic React/HTML controls and a centralized M3E-oriented system after evaluating md3.io `material`, `@m3e/web`, `@kyralabs/m3exp-web`, `@material/web`, and React Aria; recorded SSR/form caveats and a Next 16/React 19 POC boundary.
- Switched dynamic colors to the official MCU 2025 `SchemeExpressive`, added standard/medium/high contrast and early theme token cache, 30 typography roles, spacing/radius/elevation/state/z tokens, self-hosted Google Material Symbols Rounded, and the 35-shape utility/morph.
- Added theme motion scheme controls, state layers, container queries, dashboard/nav/task symbol use, and fixed calendar accessible labels/48px targets, task icon group semantics, brand image shape token, and screenshot alignment issues.
- Added reusable semantic button-group, tab, list and wavy progress primitives with route adoption; the progress component now uses distinct 40dp/20dp determinate/indeterminate waves, and agenda selection updates the calendar's roving-focus date.
- `npm test` passes 26 focused cases; `npm run type-check` and `npm run build` pass. Targeted ESLint passes for the updated shared controls and interaction components; full lint reports 34 errors/20 warnings. A read-only Google sign-in smoke check reached the deployed dashboard; local authenticated and CRUD flows remain unverified.

## Existing preview history
- 462e2e2 merged the web rewrite branch.
- 12893fe added broad Material-styled route rewrite, appearance provider, seed utility and asset cleanup.
- 2d8a4fa moved logo resolution to Brandfetch.
- d3530cc wired public Brandfetch client ID in CI.
- main-to-preview diff includes prior removal of /api/logo-resolve as part of Brandfetch replacement, not this continuation.
