# Web Rewrite Decisions

## Current decision — 2026-12-18

The user selected md3.io's community Material 3 React library (`material/react`) as the component foundation for the web rewrite. Use its components wherever provided; do not maintain a parallel custom control system. Keep Next.js/React and all existing feature, auth, API, Supabase, and persistence behavior. Current version is `material@3.19.0` stable.

The user also authorized the Android UI to move to latest stable Compose Material 3. The current catalog uses Compose Material 3 `1.5.0`, BOM `2026.12.00`, and Material 3 Adaptive `1.3.0` stable.

The only app-owned adapters are documented component gaps: Next.js link semantics, the reminder-specific calendar, semantic rich list rows not supported by the package API, passive metadata labels, and native platform file/color controls. See `DESIGN_SYSTEM.md`.

This supersedes the foundation decision and open decisions below from 2026-12-04 through 2026-12-17. Those entries explain earlier research; they are not current instructions.

## Preserved product boundary

Keep Next.js App Router, React 19, current routes, feature logic, user preferences, API contracts, auth/session behavior, integrations, and database behavior. UI migration does not authorize backend or production-data changes.

## Version evidence

On 2026-12-18, md3.io/npm list `material@3.19.0` as the stable release and `3.20.0-next` as prerelease. Android's Compose Material 3 release notes list `1.5.0` as stable and `1.6.0-alpha` as prerelease; the current Compose BOM is `2026.12.00`. Check again before future dependency updates.

Historical library comparison and earlier rationale follow below.
