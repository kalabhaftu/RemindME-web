# Current Implementation Plan

Updated 2026-12-18 to reflect the user's md3.io decision. This plan replaces the earlier custom React/CSS foundation plan.

1. Keep the current worktree, Next.js routing, React, feature logic, data contracts, APIs and Supabase backend.
2. Use `material/react` for each available control. Preserve narrowly scoped Next Link adapters, app-specific calendar behavior, semantic page layout and platform file/color controls only where the library has no matching API.
3. Migrate every user-facing route and state without removing existing actions, validation, loading/error/empty paths or preferences.
4. Retire obsolete custom controls and CSS after confirming there are no current references.
5. Keep Android on stable Compose Material 3 and verify compilation.
6. Run TypeScript and an isolated production build; do not run a broad test suite for visual migration.
7. Present the existing `localhost:3020` preview for the user’s visual check. Do not create another server or perform manual production-data mutations.
8. Update the feature matrix and document any component gaps or unverified runtime behavior honestly.

## Current source status

All route groups are being migrated in the current worktree: Home, People, Subscriptions, Tasks, Holidays, Templates, Search, Notifications, Settings/Appearance, authentication and shared route states. The source audit must still confirm no deleted component is referenced and no existing feature callback was removed. Build/type-check results and remaining manual review will be appended to `PROGRESS.md`.
