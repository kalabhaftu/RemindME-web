# Material 3 Expressive Design System

Baseline: `preview` at `d3530cc`; current implementation is an uncommitted worktree update from 2026-12-04. This is an implementation record, not a compliance certificate.

Google M3/M3E is authoritative. Check Web availability per component. Use official Material Color Utilities and Material Symbols where suitable. Custom gaps need reusable components with shared tokens, semantic/keyboard states, theming, motion and adaptive contracts.

References: [M3E](https://m3.material.io/get-started), [Color](https://m3.material.io/styles/color/the-color-system), [Typography](https://m3.material.io/styles/typography/overview), [Shape](https://m3.material.io/styles/shape/overview), [Motion](https://m3.material.io/styles/motion/overview), [official Expressive spring tokens](https://android.googlesource.com/platform/frameworks/support/+/bacd394bc5be186756fbef533089f6bed368a526/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ExpressiveMotionTokens.kt), [official Standard spring tokens](https://android.googlesource.com/platform/frameworks/support/+/bacd394bc5be186756fbef533089f6bed368a526/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StandardMotionTokens.kt), [MCU](https://github.com/material-foundation/material-color-utilities), [Symbols](https://fonts.google.com/icons).

## Foundation decision

Use native semantic HTML controls with reusable React/CSS wrappers. Keep auth and data-entry controls as real `<input>`, `<select>`, `<textarea>`, and `<button>` elements; do not place form-critical values in custom elements. The independent `material` library is evaluated for future non-form component adoption, not currently used as the overall UI foundation. Its pure shape geometry module is used for the expressive shape masks only.

## Implemented in the current worktree

- Google Material Color Utilities 0.4.0 `SchemeExpressive` with 2025 color roles and true standard/medium/high contrast levels. Old stored `high` (previously the 0.5 algorithm level) migrates to `medium` to preserve its prior appearance.
- System/light/dark/AMOLED modes; device-local preferences. Cached generated roles are applied by the pre-interactive bootstrap to avoid a saved custom seed flashing the default palette.
- Comfortable/compact density maps to a shared 4px Tailwind spacing scale; CSS tokens cover colors, typography, fixed/dim roles, elevation, opacity/state layers, control dimensions, radii, spacing and z-order.
- Fifteen baseline and fifteen emphasized typography role classes; Roboto Flex/Mono remain local Next fonts.
- Reusable native-button wrappers cover filled/tonal/outlined/text/danger buttons and icon buttons. The connected Expressive button group is used by the calendar and upcoming filters, with selected-width expansion, shape morphing, native pressed state, and 48px targets. The shared list wrapper now covers Search, People, Subscriptions, Tasks, Upcoming, Selected Day, and Notifications. Further route audits and adaptive overflow behavior remain open.
- Notifications uses a semantic tablist with roving focus, Left/Right/Home/End navigation (including RTL direction), linked tab panels, and an underline indicator.
- A reusable custom linear wavy progress indicator follows the official M3 Expressive 240×10dp container, 4dp stroke, 40dp/20dp determinate and indeterminate wavelengths, dual indeterminate segments, and progress-dependent wave amplitude. Search, Templates, and Holidays use it; this is a web implementation guided by the official API, not a port of Compose's path renderer.
- Self-hosted Material Symbols Rounded from Google Fonts via Fontsource. Navigation, dashboard quick actions, and task icon choices use symbols; Lucide remains in some secondary screens and is a migration gap.
- `material` 3.16.19 supplies the 35 named M3 Expressive shape geometries; shared `ExpressiveShape` samples these into reusable clip masks and supports CSS polygon morph transitions. The brand mark morphs from square to clover and person avatars from circle to soft burst on hover/focus.
- Expressive/standard/reduced/system motion choices. Fast/default/slow CSS spring curves and rest-to-rest durations are generated from Google's published damping and stiffness tokens; the browser fallback uses cubic curves. CSS transitions cannot retain gesture velocity when retargeted, so this is a web approximation rather than the native spring solver.
- Calendar uses an accessible grid with a single Tab stop, arrow-key day/week movement, Home/End week movement, PageUp/PageDown month movement (Shift for year), selected-date state, and a live period heading. Day labels announce reminder names/status; date/navigation targets are 48px.
- Search result loading and database failures have distinct feedback with a retry action. Dashboard/list route load failures share a retry card and avoid exposing database migration instructions. The shared modal uses native `<dialog>` top-layer behavior, and its focus handling no longer restarts when an inline close callback changes. Runtime keyboard and screen-reader checks remain open.
- Content container queries supplement viewport breakpoints; dashboard and appearance adapt to their content width.

## Remaining gaps

Source updates do not prove all 23 routes conform. The connected button group still lacks overflow behavior; split buttons, shared date/time pickers, expressive selection behavior, and route-specific retry/error states still need complete coverage. Typography roles exist but are not yet applied by name throughout JSX. We have not completed screen-reader/zoom/RTL testing across routes or validated spring retargeting and initial velocity on user gestures. The default empty state and form control patterns still need a complete component inventory and browser audit.

Source and runtime status are separate. Latest source changes compile and TypeScript checks pass; visual/runtime accessibility review is pending. A library feature table or a build alone is not compliance evidence.
