# Web Feature Parity Audit

## M3 rewrite coverage matrix

This matrix compares the shipped web behavior on `preview` with the current Material 3 Expressive presentation branch. “Source preserved” means the UI continues to call the same frontend action, Supabase table/query, or API route; it does not mean the interaction has been exercised against a live account. Runtime verification is tracked separately below.

| Area | Existing behavior to preserve | Rewrite destination | Current source status | Runtime status |
|---|---|---|---|---|
| Authentication and session | Password sign-in/sign-up, Google OAuth, magic link, callback, SSR session refresh, protected-route redirects | `/login`, auth callback, Supabase middleware | UI updated; auth handlers, callback, and session middleware unchanged; no separate inactivity-only timer was found in the web source | Login controls rendered; protected appearance route redirected to sign-in; provider submit not exercised |
| Dashboard and calendar | Counts, quick-add links, upcoming filters, month/week/agenda, day selection, task completion, snooze | `/`, dashboard and calendar panels | UI updated; reminder actions and Supabase subscriptions retained | Not yet exercised |
| People | Create/read/edit/delete, photo upload, search/filter/sort, birthday details, notification preferences | `/people/**` and people table | UI updated; existing action/API/Supabase calls retained | Not yet exercised |
| Subscriptions | Create/read/edit/delete, Brandfetch search and explicit brand choice, renewal amount/currency/cycle, notification preferences | `/subscriptions/**` and subscriptions table | UI updated; uses live Brandfetch search and logo CDN with explicit user selection; no fixed brand/logo map | Provider API returned a live `ChatGPT` match for `chatgpt.com`; form requires sign-in and was not submitted |
| Tasks | Create/read/edit/delete, icon choice, due time, recurrence/end conditions, mark done, notification preferences | `/tasks/**` and task table/detail | UI updated; stored icon keys map to one Lucide icon family, including a fallback for unknown historical values | Not yet exercised |
| Holidays | Nager.Date country browsing, add/remove public holiday reminders, custom yearly events | `/holidays` and `/holidays/new` | UI updated; public feed and reminder actions retained; custom-holiday template now pre-fills name/notes | Not yet exercised |
| Templates | Create, apply, and delete task/person/subscription/custom-holiday templates | `/templates` | UI updated; table contract retained; custom-holiday template now routes to the custom-event form | Not yet exercised |
| Notifications | Upcoming/missed grouping, in-app read-one/read-all actions | `/notifications` | UI updated; same `/api/notifications/read` endpoint retained | Not yet exercised |
| Search | Debounced authenticated search by reminder name or notes | `/search` | UI updated; same Supabase query retained | Not yet exercised |
| Settings and integrations | Notification defaults, timezone, Telegram, push tests, calendar feed, contact import, data export/import, session/account actions | `/settings` | Presentation updated; server API handlers and Supabase utilities are unchanged | Not yet exercised |
| Appearance | No previous appearance preferences | `/settings/appearance` | New client-only preferences stored in localStorage and applied as CSS tokens | Route guard verified; visual controls require an authenticated browser session |
| Legal and system states | Public privacy/terms, error, and not-found surfaces | `/privacy`, `/terms`, app error boundaries | Re-presented with shared M3 token styles | Build-rendered only |

The old route-by-route behavior inventory and known pre-existing parity gaps follow. This matrix does not mark source-level parity risks as solved; see “Parity and wiring risks to investigate.”

## Audit status and scope

- **Source-audited:** behavior below was inferred from the web feature branch source and compared with the pre-rewrite Android source at `c00054a^` where stated.
- **Runtime-verified:** none. The web app was not launched; no browser, integration, or end-to-end flow was exercised for this audit.
- **Target ref:** `preview` resolved to `2d8a4faa27e9563d760aff8496cc4cd824ce7b7a` at inspection time.
- The supplied rewrite brief contains numbered sections 1–20 and a follow-up. No section 30 text was present in the supplied file.

## Shared behavior visible in source

The web app and existing native app share the core reminder model and categories: people, subscriptions, tasks, and custom/public holiday reminders. The web implementation exposes these behaviors:

| Area | Web behavior observed in source | Key evidence |
|---|---|---|
| Authentication | Password sign-in/sign-up, Google OAuth, and magic-link OTP; SSR session refresh and protected app routes. | `src/app/login/page.tsx`, `src/app/auth/callback/route.ts`, `src/utils/supabase/middleware.ts` |
| Reminder persistence | Authenticated reads and writes for base reminders, category detail rows, recurrence rules, and notification preferences. | `src/app/actions/reminders.ts` |
| Dashboard | Reminder counts, quick-add links, upcoming filters, calendar views, selected-day detail, completion, and snooze. | `src/app/DashboardClient.tsx`, `src/components/Calendar.tsx`, `UpcomingPanel.tsx`, `SelectedDayPanel.tsx` |
| People | Birthday, gender, relationship, custom relationship, notes, avatar, computed age/zodiac/next birthday, search, filters, sort, detail/edit/delete. | `src/app/people/`, `src/components/people/PeopleTable.tsx` |
| Subscriptions | Renewal date, amount/currency/cycle, brand logo, notes, notification preferences, list/detail/edit/delete. | `src/app/subscriptions/`, `src/components/subscriptions/SubscriptionsTable.tsx` |
| Tasks | Due date/time, icon, notes, notification preferences, completion, and web recurrence settings. | `src/app/tasks/`, `src/components/tasks/TasksTable.tsx` |
| Holidays | Country public-holiday subscriptions plus custom events. | `src/app/holidays/` |
| Notifications | Upcoming/missed occurrences and in-app notifications with single/all read actions. | `src/app/notifications/`, `src/app/api/notifications/read/route.ts` |
| Search and templates | Debounced search across names/notes; named category templates with notes. | `src/app/search/page.tsx`, `src/app/templates/page.tsx` |
| Preferences | Timezone, default channels/lead/custom time, nudge delay, per-reminder channel/lead/offset settings. | `src/app/settings/page.tsx`, `src/components/forms/NotificationPrefs.tsx` |
| Account/integrations | Contact import, JSON data portability, Telegram, push, delivery tests, calendar feed, account deletion, and session logout. | `src/app/settings/page.tsx`, `src/app/api/` |

This table is a source inventory, not a claim that the paths have been exercised or that every native and web interaction is behaviorally identical.

## Parity and wiring risks to investigate

### Custom-holiday templates do not apply as templates

The web template form allows the `custom_holiday` category, but `applyTemplate` sends that category to `/holidays` without passing the template name or notes. The destination is the public-holiday browser, while the custom-event form is `/holidays/new`. In Android, the pre-rewrite navigation also fell through to `AddTask` for this category; the current rewrite falls through to `AddTaskFromTemplate`. This is a pre-existing broken interaction, not a confirmed rewrite regression.

Evidence: `src/app/templates/page.tsx` (`applyTemplate`), `src/app/holidays/new/page.tsx`; Android baseline `git show c00054a^:app/src/main/java/com/remindme/app/ui/navigation/Navigation.kt`.

### Web custom events have no per-item edit route

Web can create a custom event at `/holidays/new`, but `getEditHref` maps every `custom_holiday` to `/holidays`; there is no `/holidays/[id]` or `/holidays/[id]/edit` route. A click from an occurrence/search link therefore lands on the holiday browser rather than an event editor. The Android rewrite has a generic `EditReminder` route for this category, so cross-platform behavior differs.

Evidence: `src/lib/edit-links.ts`, `src/app/holidays/new/page.tsx`; Android `ui/navigation/NavigationKeys.kt` and `ui/screens/edit/EditReminderScreen.kt`.

### JSON backup does not restore all exported data

`GET /api/account/export` includes a `settings` object with timezone, nudge delay, and default notification values. `POST /api/account/import` validates and processes only `reminders`; it never consumes the settings object. Its recurrence and preference inserts also do not inspect returned errors. The Settings UI reports imported/skipped counts but ignores the handler's partial `errors` array. Verify expected backup scope and failure reporting.

Evidence: `src/app/api/account/export/route.ts`, `src/app/api/account/import/route.ts`, and `src/app/settings/page.tsx` (`exportData`, `importData`).

### Upcoming notification horizon differs from its generated range

`NotificationsClient` generates occurrences through 30 days but `groupOccurrences` only returns today, tomorrow, days 2–3, days 4–7, and missed items. Upcoming occurrences on days 8–30 are dropped from the rendered tab. The visible empty state says “next 7 days,” so this may be intentional; compare with the intended native Notifications horizon before changing it.

Evidence: `src/app/notifications/NotificationsClient.tsx` (`groupOccurrences`, `occurrenceGroups`).

### Task recurrence is web-specific relative to the old Android UI

Web task creation/edit supports daily, weekly, or monthly repeats and end conditions (never, after a count, or on a date). The pre-rewrite native AddTask UI/viewmodel saved `frequency = "none"` and exposed no recurrence controls. This is a cross-platform capability difference, not evidence of a regression in the Android UI rewrite; decide explicitly whether the mobile app should gain this web behavior.

Evidence: `src/app/tasks/new/page.tsx`, `src/app/tasks/[id]/edit/page.tsx`; old Android `git show c00054a^:app/src/main/java/com/remindme/app/ui/screens/add/AddTaskScreen.kt` and `AddTaskViewModel.kt`.

### Avatar upload route lacks visible user/file validation

The people create/edit forms call `POST /api/cloudinary/upload`. That handler streams any supplied file to Cloudinary but contains no visible authentication call, MIME validation, or file-size check. Middleware excludes `/api` paths, so this handler needs an explicit authorization review. This is a route-level security/validation finding from source, not a runtime exploit test.

Evidence: `src/app/api/cloudinary/upload/route.ts`, `src/app/people/new/page.tsx`, `src/app/people/[id]/edit/page.tsx`, and `src/utils/supabase/middleware.ts`.

## Web design-system relationship to the Android rewrite brief

The web app is the functional reference, not an Android visual reference. Its current styling uses inline hex colors, arbitrary sizes/radii, gradients, blur/glass effects, and emoji labels (`src/components/AppShell.tsx`, `src/lib/constants.ts`). The supplied rewrite brief's sections 5–6 require the Android target to use centralized Material 3 Expressive tokens and avoid those patterns. Preserve interactions, data, and integrations while using the Android design system for the native rewrite.

## Verification status

- `npm run build` passed and generated all 32 page/static outputs, including `/settings/appearance`.
- `npm run type-check` passed.
- `npm run lint` still fails with 37 errors and 20 warnings, down from the pre-rewrite baseline of 48 errors and 32 warnings. The remaining findings include longstanding hook and `any` patterns across the source tree; the backend paths listed in the audit were not changed.
- Local browser checks confirmed the login controls render at phone width and signed-out access to `/settings/appearance` redirects to `/login`. No credentials were entered, and authenticated writes, provider sign-in, push, Telegram, calendar feeds, uploads, and import/export were not exercised.
- Brandfetch’s live search returned a `ChatGPT` result for `chatgpt.com`; the signed-in subscription form and logo CDN rendering were not browser-tested.

`package.json` defines `test` as `echo "No tests yet"`; `src/utils/computed-fields.test.ts` exists but is not wired into that script.
