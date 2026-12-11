# Implementation Plan

Baseline for this continuation: preview 46a4aad. Preserve auth/data contracts; keep current framework unless measured evidence requires migration.

1. Baseline/safety: confirm clean branch, backend boundary and build/type/lint/test baseline.
2. Inventory all pages/APIs/components/dialogs/forms/preferences/integrations/hidden states; trace interactions to persistence/feedback.
3. Compare maintained M3E candidates for React/Next SSR, expressive coverage, accessibility, browser, license, maintenance and bundle. **Decision recorded:** custom native React/CSS foundation; the md3.io package stays a shape-geometry utility because of documented SSR/form risks. Gate: cross-browser/form validation remains open.
4. Implement semantic roles, expressive type/emphasis, shape/morphs, spacing/dimensions, elevation/state/opacity, icons, sizes, springs, responsive layout/focus. Partial source implementation exists; gate: token/contrast/state checks remain open.
5. Implement safe appearance modes/seed/contrast/density/motion/nav and persistence. Gate: theme/storage/system/no-flash tests.
6. Rebuild shell and surfaces with adaptive layouts and all applicable states. Gate: route and viewport review.
7. Verify each feature with authorized staging account; include errors/retry/realtime.
8. Verify motion/accessibility: springs/reduced motion, keyboard/SR, WCAG, zoom, RTL, targets.
9. Measure performance and test supported browsers/throttling.
10. Run unit/component/integration/e2e/visual/a11y/responsive/theme/auth/API/realtime/error regression; reconcile docs.

Steps 1–2 partial. Foundation selected and first token/component slice implemented. Other gates are open; unavailable service flows remain explicitly unverified.
