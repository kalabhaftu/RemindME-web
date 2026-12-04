# Rewrite Progress

Baseline: 2026-12-04, `preview` d3530cc. Current worktree changes are uncommitted.

- 23 pages are restyled in source; auth/data paths mostly remain.
- Chosen foundation is native semantic React/HTML plus centralized CSS/tokens; no Next replacement.
- `SchemeExpressive` 2025 seed palette, three contrast levels, 30 type role classes, Material Symbols, 35 shape utility/morph, semantic state layers, density-spaced Tailwind utilities, reduced/standard/expressive motion, and content container queries now exist in source.
- Reusable button/icon-button/button-group, tab, list and progress primitives are added; current route adoption is partial. Search failures and shared route-load failures now show retry states.
- Search, Templates, and Holidays now use a custom linear wavy progress indicator based on official M3E dimensions, separate 40dp/20dp determinate/indeterminate wavelengths, amplitude, and dual-segment indeterminate behavior, including a reduced-motion static state.
- Motion curves are generated from Google's published expressive/standard spring constants with separate fast/default/slow effects/spatial curves and reduced-motion overrides. CSS transition curves remain rest-to-rest approximations without gesture velocity continuity.
- Calendar source now has grid semantics, roving focus, keyboard movement and date selection announcements; selecting an agenda day updates the grid focus target. The mobile add target now meets the 48px minimum; earlier form/appearance screenshot alignment corrections remain in source.
- The top-bar overflow menu now closes after focus leaves it rather than unmounting its focused item on Tab; browser focus-order verification remains pending.
- `npm test`: 27 passed. `npm run type-check`: passed. `npm run build`: passed, 32 route outputs, with Next's existing middleware migration warning. Targeted ESLint passed on the changed login, search, mobile hint, select and list files; whole-app lint reports 34 errors/20 warnings across the codebase. A read-only Google sign-in smoke check reached the deployed dashboard; localhost still redirects to the deployed app, so local authenticated and CRUD flows remain unverified. No backend or Supabase settings were changed.
- Full M3 Expressive, authenticated flows, WCAG, browser matrix and performance remain unverified.

| Phase | Status |
|---|---|
| Repo/route audit | Partial; component and keyboard audits identified further gaps |
| Feature/interaction inventory | Partial; route runtime states remain unverified |
| M3E system | Partial implementation; reusable primitives exist, route adoption and component gaps remain |
| Appearance | 3 contrast levels/modes/cache source implemented; palette pair contrast suite added; no-flash browser check pending |
| Adaptive shell | Container queries added; multi-pane list-detail behavior unproved |
| Route presentation | Source present; visual/flow checks incomplete |
| API verification | Incomplete; no authenticated sweep |
| Motion/accessibility | Published spring parameters mapped to CSS; calendar keyboard model implemented; wavy progress reduced-motion state added; SR/RTL/gesture and route audit incomplete |
| Performance | Unmeasured |
| Regression | 27 focused unit tests pass; component/integration/e2e/browser/a11y suite incomplete |

Backend boundary checked: `git diff` is empty for app actions, API routes, Supabase utilities, auth helper and middleware. Historical checks in AUDIT.md and TESTING.md must be rerun after later changes.
