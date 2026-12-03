# Web UI Material 3 Expressive Audit

**Reviewed:** 2026-12-04 (Africa/Nairobi)
**Checkout:** `RemindME-web`, branch `feat/web-material3-expressive-rewrite`
**Scope:** Google’s current M3 Expressive Web availability, candidate libraries, Next.js fit, and the branch’s current build/lint baseline.

## Evidence labels

Google and library feature statements below are based on their published documentation and were not independently verified in a browser unless explicitly marked as measured. The local checks measured here cover the Next production build, TypeScript, ESLint, and Node server rendering only. No browser hydration, visual comparison, keyboard, screen-reader, or cross-browser run was performed.

At the time of the baseline checks, the only tracked working-tree changes outside these docs were package-manifest additions for `material@3.16.19` and `@material/material-color-utilities@0.4.0`. The Material Web-component candidate was subsequently removed after its SSR/form-upgrade limitations were weighed against this app's sign-in and form requirements. The official Material Color Utilities package remains and now generates the app's Material 2025 tonal roles. The final implementation state and measured checks are recorded in **Rewrite verification** below; the earlier library comparison is retained as decision context.

## Official Google M3 Expressive status

Google presents M3 Expressive as an expansion of M3: updated and new components, emphasized typography, spring motion, and an expanded shape library. The design guidance and implementation availability are separate. Google's component pages show that several expressive variants are not implemented for Web. These statuses are from Google's availability tables, not from local runtime checks.

| Surface | Google Web baseline status | Google Web Expressive status | Practical implication |
|---|---|---|---|
| Lists | Available | Unavailable | Baseline list implementations do not supply the newer segmented and expressive selection treatment. |
| App bars | Unavailable | Unavailable | App bars and their flexible/search variants need a Web implementation. |
| Typography | Available | Unavailable | The baseline type scale exists for Web; the emphasized M3E type styles do not have an official Web implementation. |
| Time picker | Unavailable | Unavailable | There is no official Web picker implementation, including the newer scroll variant. |
| Motion physics | Compatible with Compose spring specifications | No official Web component package | The spring behavior can be translated from Google's specs, but the Web motion runtime remains an implementation task. |

Sources: [M3 overview](https://m3.material.io/get-started), [lists](https://m3.material.io/components/lists/overview), [app bars](https://m3.material.io/components/app-bars/), [typography](https://m3.material.io/styles/typography/overview/), [time pickers](https://m3.material.io/components/time-pickers/), [motion physics](https://m3.material.io/styles/motion/overview/how-it-works).

The official Android Compose implementation is the most direct implementation reference for M3E behavior; it does not make those APIs available to this React application. [Compose Material 3 documentation](https://developer.android.com/develop/ui/compose/designsystems/material3).

## Library alternatives

| Option | Published scope and Next fit | Decision-relevant gaps and risks | Verification here |
|---|---|---|---|
| `material` on [md3.io](https://md3.io/) | Independent M3/M3E web-component library with React adapters. Its docs say React 18/19 and Next.js are supported, including App Router SSR. The branch currently pins version 3.16.19. The package offers a broad component catalog and theming. | It is not Google’s implementation; its M3E conformance is the project’s claim. Shadow-root internals are styled via its custom properties, not ordinary Tailwind selectors. Its SSR docs describe pre-upgrade and Declarative Shadow DOM tradeoffs: elements are inert before upgrade; focus can be lost and a password can be cleared during upgrade; a form submitted before the script runs can lack component values; and the React SSR bridge has context and Suspense limits. | Node SSR smoke checks passed; details below. No Next component integration or browser hydration was tested. GitHub showed low adoption at review (20 stars, 3 forks); those counts are a point-in-time signal, not a quality measure. |
| `@kyralabs/m3exp-web` | Independent M3E implementation with React bindings. | Its v1 documentation explicitly says React components are client-rendered only and recommends `dynamic(..., { ssr: false })` for Next. This conflicts with the current App Router’s server-rendered approach and is a poor default for shared or form-critical components. | Documentation reviewed only; not installed or run. |
| Official `@material/web` | Google’s Web Components library for baseline M3, usable from React as custom elements. | It is not M3 Expressive. The repository says it is in maintenance mode and has no planned new features or components, so it is not a foundation for closing the expressive gaps above. | Official repository and roadmap reviewed; not installed or run. |
| React Aria | Adobe’s unstyled React components and hooks provide accessibility, keyboard, interaction, and state behavior. Its SSR documentation covers Next.js. | React Aria does not provide M3 tokens, visual styles, M3E shapes, or a Material layout system. It can supply behavior under our own React/CSS components, but those visuals and composition remain ours to implement. | Documentation reviewed only; not installed or run. |

Sources: [md3.io coverage and known limits](https://md3.io/why/), [React integration](https://md3.io/develop/frameworks/react/), [SSR details](https://md3.io/develop/server-rendering/), [md3.io repository](https://github.com/floor/material), [Kyralabs SSR guide](https://m3e.kyralabs.dev/get-started/ssr/), [official Material Web repository](https://github.com/material-components/material-web) and [roadmap](https://github.com/material-components/material-web/blob/main/docs/roadmap.md), [React Aria overview](https://react-aria.adobe.com/), [React Aria SSR](https://reactspectrum.blob.core.windows.net/reactspectrum/973600642fd26e1d4647ff8e10a0c3197198818c/docs/react-aria/ssr.html).

## Historical `material` package SSR proof of concept

These two checks were measured locally with Node and the installed package, not in Next.js or a browser:

1. `react-dom/server` with `material/react` rendered a native form containing `<m-text-field ...>` and `<m-button ...>` elements with labels and attributes.
2. Importing `material/ssr/react` before rendering emitted `<m-button data-mtrl-ssr>` with a Declarative Shadow DOM `<template shadowrootmode="open">`.

This confirmed server rendering was possible for the package in isolation. It did **not** verify Next App Router integration, CSS loading order, first-paint layout stability, hydration, custom-element upgrade behavior, form submission, accessibility, or visual fidelity. Given the documented upgrade behavior and login/password forms, the package was removed rather than used as a production control layer.

## Current checkout checks

Commands run on 2026-12-04 with the package manifest additions above and no application source changes:

| Command | Result | Evidence / limits |
|---|---|---|
| `npm run build` | **Passed** | Next.js 16.2.10 using Turbopack compiled successfully, completed TypeScript, and generated all 31 static pages. Existing warning: the `middleware` file convention is deprecated in favor of `proxy`. This build does not import the new package from app source. |
| `npm run type-check` | **Passed** | `tsc --noEmit` exited successfully. |
| `npm run lint` | **Failed** | ESLint reported **48 errors and 32 warnings** across the existing `src` tree. Examples include `no-explicit-any`, `react-hooks/refs`, `react-hooks/set-state-in-effect`, `react-hooks/immutability`, and `prefer-const`. Since source files were unchanged for this run, these are the current branch baseline, not findings introduced by a Material component integration. |

The package’s `test` script was a placeholder that prints “No tests yet”; no browser or component test suite was run for this baseline audit. These baseline results predate the active UI implementation and must not be treated as verification of the rewrite.

## Rewrite verification

Checks run on the implementation branch on 2026-12-04:

| Check | Result | Limits |
|---|---|---|
| `npm run build` | **Passed** | Next.js generated all 32 page/static outputs, including `/settings/appearance`. Existing warning: Next.js deprecates the `middleware` convention in favor of `proxy`. |
| `npm run type-check` | **Passed** | `tsc --noEmit` exited successfully after the UI changes. |
| `npm run lint` | **Failed: 37 errors, 20 warnings** | This is lower than the pre-UI baseline of 48 errors and 32 warnings. Remaining findings include existing `any` types and hook patterns in application code. The lint script covers `src`, including backend files, and no backend files were changed in this UI branch. |
| `git diff --check` | **Passed** | No whitespace errors in the patch. |
| Local browser | **Partial** | `/login` rendered with email/password, Google, sign-up, and magic-link controls at phone-width. A signed-out request to `/settings/appearance` redirected to `/login`, confirming the existing auth boundary. No credentials were submitted and authenticated screens/data-write flows were not exercised. |
| Brandfetch live query | **Passed** | Official Brand Search API returned a live `ChatGPT` result for `chatgpt.com` using the local client ID. This verified search only; the subscription form and image CDN were not opened in an authenticated browser. |

The app and data backend were kept out of scope. `src/app/actions/`, `src/app/api/`, `src/utils/supabase/`, `src/lib/auth-helper.ts`, and `src/middleware.ts` have no changes in the working diff. Supabase session refresh and route protection remain in the existing middleware; no web-specific inactivity-only logout timer was found in source.
