# Remaining Work

Baseline: preview d3530cc; continuation status is in PROGRESS.md.

- Continue mapping actual app components and routes to M3E specs and gaps.
- Migrate remaining secondary Lucide icons where Material Symbols is appropriate; remove remaining emoji and raw semantic colors.
- Verify all semantic contrast pairs for custom seeds and modes; browser-check first paint and storage failures.
- Browser-verify spring transitions and reduced motion. CSS springs are sampled rest-to-rest approximations; gesture-driven initial velocity/retarget continuity is not represented.
- Add adaptive overflow behavior to the expressive ButtonGroup; build a split button and shared date/time picker behaviors/states.
- Browser-check native dialog background inertness, descriptions, and route-wide focus/keyboard behavior.
- Extend container-aware adaptive layouts; evaluate list-detail/support pane and foldable behavior.
- Complete INTERACTION_MATRIX with staging account and verify persistence/feedback for all routes.
- Audit every button/link/menu/form/dialog/tab and loading/empty/error/retry/success state, including all route-specific server failures.
- Fix/remove custom holiday edit affordance; test Brandfetch failures/fallback; review import/export and realtime handling.
- Test 320–2560px plus intermediate, zoom, keyboard/touch, RTL, SR and WCAG 2.2 AA across themes.
- Verify Chrome/Edge/Firefox/Safari/Android Chrome/iOS Safari.
- Measure LCP/INP/CLS, route bundles, requests, throttled/low-end performance.
- Expand the 26 focused unit tests with component/integration/e2e/visual/a11y/theme/auth/API/realtime/error coverage.
- Re-run build/types/lint/tests and final interaction audit. Keep backend separate from UI changes.
