# Known Issues and Risks

Baseline: `preview` d3530cc; see worktree code and PROGRESS for continuation changes. Source findings require runtime recheck before closure.

| ID | Finding | Status |
|---|---|---|
| M3E-01 | Full expressive component inventory and route-by-route conformance remain incomplete. | Open |
| M3E-02 | Native React/CSS foundation selected; the library comparison was source-based. No integration proof of concept was built or run. | Decision made; validation open |
| M3E-03 | Standard/medium/high contrast generation passes 4.5:1 checks for semantic text pairs across seeds, modes and contrast levels. Non-text and rendered UI pairings still need audit. | Partial |
| M3E-04 | Theme roles are cached and applied in the pre-interactive bootstrap; browser first-paint test pending. | Source fixed; runtime open |
| M3E-05 | CSS spring curves now derive from published Google damping/stiffness tokens, with separate speeds and effects/spatial channels; gesture velocity/retarget continuity remains unimplemented. | Partial |
| M3E-06 | Calendar and mobile add targets meet the 48px minimum; other route targets require full audit. | Source fixed; runtime open |
| M3E-07 | Calendar grid has roving focus, arrow/Home/End/PageUp/PageDown movement, selected-cell state, live period title and reminder labels. Selecting an agenda day also updates the roving-focus target. Screen-reader testing remains pending. | Source fixed; runtime open |
| M3E-08 | Brand image uses defined shape corner token. | Source fixed |
| M3E-09 | Task icon chooser uses a named text span for role=group. | Source fixed |
| M3E-10 | Some emoji/raw category colors remain. | Open |
| M3E-11 | Tailwind spacing is now derived from the adjustable M3 spacing token; density coverage across custom fixed gaps needs audit. | Partial |
| M3E-12 | Container queries and dashboard/appearance adaptation exist; list-detail/support panes and foldables remain unproven. | Partial |
| DATA-01 | No per-item custom holiday editor for edit links. | Open |
| DATA-02 | Export settings not restored by import; partial failures need review. | Open |
| DATA-03 | Notifications generated through day 30 while only the first 7 upcoming days were displayed. A 30-day section is now present in source; runtime behavior remains open. | Source fixed; runtime open |
| SEC-01 | Avatar upload lacks visible auth/MIME/size checks; separate backend review. | Open |
| SEC-02 | No app-side inactivity logout is present in old Android, old web, or the rewrite. Middleware/session refresh exists, but actual Supabase inactivity and time-box settings are not verified. The checked-in 30-day SQL uses a connection-local setting; its durable `auth.config` update is commented out. | Open; confirm project Auth settings before making any change |
| M3E-13 | Search and shared route-load failures have explicit retry states; route-by-route failure coverage remains incomplete. | Partial |
| M3E-14 | Native `<dialog>` provides the modal top layer and background inertness; focus and description behavior have source coverage but still need browser and screen-reader checks. | Source fixed; runtime open |
| M3E-15 | Custom wavy linear progress indicator is implemented and adopted in Search, Templates, and Holidays, with separate official 40dp determinate / 20dp indeterminate wavelengths and a visible stop dot until 100%; rendered motion and screen-reader output still need browser verification. | Source fixed; runtime open |
| M3E-16 | Connected button group and reusable semantic list wrapper now have route adoption; overflow adaptation, pressed-shape motion, and visual/runtime checks remain. | Partial |
| M3E-17 | Notifications now uses tablist/tab/tabpanel semantics and keyboard navigation. Screen-reader and browser focus-order checks remain. | Source fixed; runtime open |
| TEST-01 | Focused Node test runner covers 27 theme/shape/motion/calendar-navigation/computed-field cases. Component and end-to-end suites remain open. | Partial |
| BRAND-01 | Brandfetch replaced resolver; direct failure/fallback paths untested. | Open |

Latest checks on 2026-12-04: 27 tests, type-check, build, and targeted ESLint on the changed UI files passed; whole-app lint reports 34 errors/20 warnings. A read-only Google sign-in reached the deployed dashboard without using reminder actions. The local login page was visually checked; local authenticated and CRUD flows remain unverified because localhost redirects to the deployed app. No backend or Supabase settings were changed.
