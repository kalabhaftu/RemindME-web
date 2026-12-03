# Web UI Rewrite Decisions

**Reviewed:** 2026-12-04 (Africa/Nairobi)
**Checkout:** `RemindME-web`, branch `feat/web-material3-expressive-rewrite`

## Decisions

### 1. Treat Google’s M3 guidance as the design source, not as a Web component package

Google’s M3E pages provide the design and behavior target, but the availability matrix marks several expressive Web implementations unavailable. We will describe the site as M3E-inspired only where the implementation follows those specs; we will not imply that Google ships an official React M3E library. See [AUDIT.md](AUDIT.md) for the platform matrix and source links.

### 2. Keep Next.js 16, React 19, and Tailwind as the application foundation

The app is already built on Next.js 16.2.10, React 19.2.4, and Tailwind 4.3.2. Keep page layout and domain screens in the existing React/Tailwind architecture. Use shared CSS custom properties for M3 color, typography, shape, state, and motion tokens so the web implementation has one styling source. Do not convert the whole site to Shadow DOM components.

### 3. Use Material Color Utilities with native React controls

The `material@3.16.19` candidate was removed. Its own SSR documentation describes upgrade-time focus loss, password clearing, and form-value limitations. Those behaviors are too risky for the app's sign-in and account forms without extensive browser validation. The isolated SSR checks were useful for evaluating the candidate, but did not establish safe integration.

Keep `@material/material-color-utilities@0.4.0` as the color engine. The implementation generates Material 2025 tonal roles from a user-selected seed, then applies shared CSS tokens across one React component system. Native inputs and buttons retain browser form behavior. More complex controls will be custom React/CSS with explicit keyboard and accessibility behavior. The app does not yet have browser evidence for hydration, keyboard, screen-reader, contrast, or M3E visual fidelity; those checks remain required.

### 4. Keep React Aria as an option for complex behavior gaps

React Aria is a reasonable behavior layer for custom React components that need complex keyboard, focus, selection, or accessibility behavior. It is intentionally unstyled and does not provide M3E tokens or visuals, so pairing it with the project’s token-based CSS remains necessary. Do not add it solely for simple native controls without a specific interaction gap.

### 5. Use Brandfetch's live Brand Search and Logo APIs for subscription marks

Use `NEXT_PUBLIC_BRANDFETCH_CLIENT_ID` from the local/Vercel/GitHub build environment. Brand Search and Logo API documentation states that the client ID is designed to be public in browser requests; the subscription form searches the entered service name and requires the user to choose one returned domain. The app embeds the selected domain's CDN URL with a no-lettermark 404 fallback, while the existing reminder contract persists the selected `logo_domain`. Do not ship the separate server-side Brand API key to the browser unless a server-only Brand API use is added. Sources: [Brand Search API](https://docs.brandfetch.com/brand-search-api/overview), [Logo API](https://docs.brandfetch.com/logo-api/overview).

### 6. Do not select the other reviewed options as the current foundation

- Do not use `@kyralabs/m3exp-web` as a shared server-rendered component base until its documented client-only limitation changes or a client-only use is explicitly accepted.
- Do not adopt official `@material/web` for M3 Expressive: it supplies baseline M3 Web Components and its repository is in maintenance mode, with no planned feature work.
- Keep library selection reversible until the POC confirms behavior in this app. The independent project claims and their accessibility/browser test descriptions are not local test evidence.

## Historical baseline check results

Before the UI rewrite, `npm run build` and `npm run type-check` passed. `npm run lint` failed with 48 errors and 32 warnings in existing source files. These historical results were measured with only package-manifest changes and new documentation in the working tree; no M3 component integration was present. Final implementation checks are recorded below and in [AUDIT.md](AUDIT.md).

## Rewrite status

The app architecture decision is made and the M3 token system, responsive shell, appearance preferences, and route styling are implemented on the feature branch. The Next production build and TypeScript check pass. A phone-width local login render and the signed-out appearance redirect were checked in a browser. Authenticated data flows and the visual appearance controls still need an authenticated-browser review before calling runtime parity complete. Current lint results are recorded in [AUDIT.md](AUDIT.md).
