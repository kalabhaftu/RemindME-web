# Web UI Rewrite Audit

Baseline: 2026-12-04, branch `preview`, commit `d3530cc`. Current worktree is an uncommitted continuation. This is a source review, not a completion claim.

## State
Preview restyles 23 App Router pages and adds local Appearance controls. This continuation adds centralized tokens, expressive theme generation, symbol/shape utilities, state layers, adaptive container queries, and fixes several interaction semantics. Most auth/reminder paths remain untested. The app is **not verified as full Material 3 Expressive**; source and build checks do not prove route behavior, color contrast, full component coverage, gesture spring physics or WCAG conformance.

Stack: Next.js 16, React 19, Tailwind 4, official `@material/material-color-utilities` 0.4.0, Material Symbols Rounded from Google Fonts, and the independent `material` package's shape-geometry subpath. The app foundation is native React/HTML with custom CSS and React wrappers. Theme generation uses `SchemeExpressive`/2025 roles. This component-foundation decision avoids custom-element form submission and pre-upgrade input behavior; it is not a decision to replace the app stack.

## Google M3E findings
Google's specification is authoritative. M3E covers component patterns, emphasized type, expanded shapes/morphs, spring motion, interaction states, adaptive layout and accessibility. Web availability tables mark expressive lists/typography unavailable and app bars unavailable for Web.

| Area | Existing state |
|---|---|
| Color | SchemeExpressive seed roles, fixed/dim/surface roles, standard/medium/high contrast levels and cached bootstrap colors now exist. Unit tests check defined semantic text pairs across sampled seeds, modes and contrast levels; full component/background pair measurements and browser checks remain. |
| Type | Roboto Flex/Mono plus 15 baseline and 15 emphasized typography classes; route-by-route use and language script sizing are not audited. |
| Shape | Shared helper exposes the 35 Material expressive shape geometries, plus square-to-clover CSS morph; shape use is still limited. |
| Motion | Fast/default/slow spatial/effects spring curve tokens, standard/expressive choices and reduced-motion support exist; gesture velocity/retarget behavior is unverified. |
| Components | Shared native HTML/React controls, button groups, list/tabs/progress primitives, semantic state-layer styles and existing dialogs/forms exist; route adoption and expressive component/state coverage remain incomplete. |
| Adaptive | Viewport breakpoints, content container queries and dashboard split layout exist; list-detail/support panes and foldable behavior are not demonstrated. |
| Accessibility | Calendar reminder status labels, 48px day/navigation targets, proper task icon group labels, native semantics and focus styling exist; WCAG 2.2 AA audit is incomplete. |

Sources: [M3E](https://m3.material.io/get-started), [Lists](https://m3.material.io/components/lists/overview), [Typography](https://m3.material.io/styles/typography/overview), [Color](https://m3.material.io/styles/color/the-color-system), [Motion](https://m3.material.io/styles/motion/overview/how-it-works), [Canonical layouts](https://m3.material.io/foundations/layout/canonical-examples/overview).

## Component foundation review and decision
`material` from md3.io 3.16.19 was the strongest maintained React/Next candidate reviewed (React 18/19, SSR, 36 baseline/Expressive components, MIT), but not every guideline option is covered. Its official SSR documentation records that pre-upgrade interactions can lose focus and clear passwords under declarative shadow DOM, and pre-script form submission can omit values. A temporary Next 16/React 19 POC built and posted a dummy form after hydration; no real auth/no-JS/pre-hydration flow was proven. Those caveats affect this app's auth/data entry, so native semantic controls and custom shared React/CSS patterns were selected. The pure shape geometry module is used without the component adapters.

`@m3e/web` documents a Lit React adapter that mounts client-side; `@kyralabs/m3exp-web` documents no SSR/RSC and unverified hydration parity. Google's `@material/web` is maintenance mode and baseline M3, not full Expressive. React Aria offers behavior, not M3E visuals. Library claims alone are not local evidence. Sources: [md3.io coverage and limits](https://md3.io/why/), [React support](https://md3.io/develop/frameworks/react/), [SSR caveats](https://md3.io/develop/server-rendering/), [repo](https://github.com/floor/material), [Kyralabs SSR](https://m3e.kyralabs.dev/get-started/ssr/), [Material Web](https://github.com/material-components/material-web), [React Aria](https://react-aria.adobe.com/).

## Backend boundary
The current UI worktree has no diff in reminder actions, API routes, Supabase utilities, auth-helper or middleware. Earlier Brandfetch work deleted /api/logo-resolve and moved lookup to direct Brandfetch calls. This predates this continuation; record as integration replacement without inferring backend harm. No web inactivity-only logout timer was found. Supabase client auto-refresh and middleware session refresh are present; project-level inactivity/time-box settings were not inspected.

## Current checks
`npm test` passed 26 focused tests; `npm run type-check` passed; `npm run build` passed and generated 32 route outputs, with Next's existing middleware-to-proxy deprecation. Targeted ESLint passed for the updated shared controls, calendar, app shell, notifications tabs, modal and appearance provider. Whole-app `npm run lint` reports 34 errors and 20 warnings across the codebase. A read-only Google sign-in smoke check reached the deployed dashboard; it did not verify the current local worktree or any CRUD flow. Starting at localhost redirected to the deployed app. No data, backend files or Supabase settings were changed. See TESTING.md.
