# Web Route Inventory

## Audit status

- **Source-audited:** route files, their visible interactions, shared components, and referenced API handlers were inspected in the web feature branch.
- **Runtime-verified:** partial. The local login rendered at phone-width; `/settings/appearance` redirected to `/login` for a signed-out browser as expected. No authenticated route or write flow was exercised. The original inventory below was source-audited against preview.
- **Audit target:** `preview` resolved to commit `2d8a4faa27e9563d760aff8496cc4cd824ce7b7a` at the time of inspection.

## App Router pages

There are 23 page routes after adding `/settings/appearance`. The Supabase middleware redirects signed-out requests to these app pages to `/login`, except `/login`, `/terms`, and `/privacy`, which are public. `/auth/callback` is also public but is a Route Handler, not a page route.

| Route | Source file | Main behavior |
|---|---|---|
| `/` | `src/app/page.tsx`, `src/app/DashboardClient.tsx` | Dashboard counts, quick add, upcoming reminders, calendar, selected-day panel, mark done, and snooze. Unauthorized data loads redirect to login. |
| `/login` | `src/app/login/page.tsx` | Email/password sign-in and sign-up, Google OAuth, and magic-link OTP. |
| `/terms` | `src/app/terms/page.tsx` | Public terms document. |
| `/privacy` | `src/app/privacy/page.tsx` | Public privacy document. |
| `/settings` | `src/app/settings/page.tsx` | Notification defaults, timezone, Telegram, calendar subscription, contact import, account data, sessions, and account deletion. |
| `/settings/appearance` | `src/app/settings/appearance/page.tsx` | Device-local theme mode, seed palette, contrast, density, motion, and wide-screen navigation preferences. |
| `/people` | `src/app/people/page.tsx`, `src/app/people/PeopleClient.tsx` | People list with search, relationship and gender filters, sorting, and realtime refresh. |
| `/people/new` | `src/app/people/new/page.tsx` | Create a person with avatar, birthday, gender, relationship, notes, and notification preferences. |
| `/people/[id]` | `src/app/people/[id]/page.tsx`, `PersonDetailClient.tsx` | Person detail with edit and delete actions. |
| `/people/[id]/edit` | `src/app/people/[id]/edit/page.tsx` | Edit person fields, avatar, and notification preferences. |
| `/subscriptions` | `src/app/subscriptions/page.tsx`, `SubscriptionsClient.tsx` | Searchable subscription list, sorted by next renewal; realtime refresh. |
| `/subscriptions/new` | `src/app/subscriptions/new/page.tsx` | Create a subscription with brand/logo lookup, renewal date, amount, currency, cycle, notes, and notification preferences. |
| `/subscriptions/[id]` | `src/app/subscriptions/[id]/page.tsx`, `SubscriptionDetailClient.tsx` | Subscription detail with edit and delete actions. |
| `/subscriptions/[id]/edit` | `src/app/subscriptions/[id]/edit/page.tsx` | Edit subscription data and notification preferences. |
| `/tasks` | `src/app/tasks/page.tsx`, `TasksClient.tsx` | Searchable task list, mark done, and realtime refresh. |
| `/tasks/new` | `src/app/tasks/new/page.tsx` | Create a task with icon, due date/time, repeat frequency/end condition, notes, and notification preferences. |
| `/tasks/[id]` | `src/app/tasks/[id]/page.tsx`, `TaskDetailClient.tsx` | Task detail with edit and delete actions. |
| `/tasks/[id]/edit` | `src/app/tasks/[id]/edit/page.tsx` | Edit task details, recurrence frequency, notes, and notification preferences. |
| `/holidays` | `src/app/holidays/page.tsx` | Browse Nager.Date public holidays by country; subscribe or remove reminders. Also links to custom-event creation. |
| `/holidays/new` | `src/app/holidays/new/page.tsx` | Create a custom event with a date, notes, yearly recurrence, and notification preferences. |
| `/templates` | `src/app/templates/page.tsx` | Create, apply, and delete templates for task, person, subscription, and custom-holiday categories. |
| `/notifications` | `src/app/notifications/page.tsx`, `NotificationsClient.tsx` | Upcoming, in-app, and missed tabs; mark one or all in-app notifications read. |
| `/search` | `src/app/search/page.tsx` | Debounced search of reminder names and notes across categories. |

The shell is `src/components/AppShell.tsx`. Its five main categories are Home, People, Subscriptions, Tasks, and Holidays. Search, Templates, and Settings are desktop shortcuts and mobile overflow-menu links. `MobileAppHint` is included on authenticated shell pages.

## Other app-level routes

These are not page routes:

- `src/app/auth/callback/route.ts` exchanges the Supabase OAuth/magic-link code for a session and redirects to the requested local path.
- `src/app/error.tsx` and `src/app/not-found.tsx` provide error and not-found surfaces.
- `src/app/firebase-messaging-sw.js/route.ts` serves the Firebase messaging service worker.

## API Route Handlers

| Method and path | Source file | Purpose |
|---|---|---|
| `POST /api/auth/check-email` | `src/app/api/auth/check-email/route.ts` | Rate-limited email existence/provider lookup used by authentication. |
| `GET/POST/DELETE /api/settings/telegram` | `src/app/api/settings/telegram/route.ts` | Save, inspect, mask, and remove a Telegram bot token. |
| `POST/PUT /api/settings/telegram/chat-id` | `src/app/api/settings/telegram/chat-id/route.ts` | Save a chat ID or discover it from Telegram updates. |
| `POST /api/channels/[channel]/test` | `src/app/api/channels/[channel]/test/route.ts` | Send a test via email, push, Telegram, or in-app notification. |
| `POST /api/notifications/read` | `src/app/api/notifications/read/route.ts` | Mark one in-app notification or all unread notifications read. |
| `DELETE /api/account` | `src/app/api/account/route.ts` | Delete the authenticated account after explicit confirmation. |
| `GET /api/account/export` | `src/app/api/account/export/route.ts` | Download reminder records and selected user settings as RemindME JSON. |
| `POST /api/account/import` | `src/app/api/account/import/route.ts` | Import reminder records from RemindME JSON, skipping category/name duplicates. |
| `POST /api/contacts/import` | `src/app/api/contacts/import/route.ts` | Import parsed vCard contact names and birthdays as people reminders. |
| `POST /api/cloudinary/upload` | `src/app/api/cloudinary/upload/route.ts` | Upload an avatar image to Cloudinary. The handler has no visible authentication check or file-size/MIME validation; verify before relying on it. |
| `GET/POST /api/calendar/feed-url` | `src/app/api/calendar/feed-url/route.ts` | Get or rotate a private calendar-feed token and return webcal/HTTPS URLs. |
| `GET /api/calendar/feed/[token]` | `src/app/api/calendar/feed/[token]/route.ts` | Serve a token-protected ICS calendar feed. |
| `GET /api/cron/keep-alive` | `src/app/api/cron/keep-alive/route.ts` | Secret-authenticated database keep-alive query. |

`getAuthenticatedUser` in `src/lib/auth-helper.ts` accepts either Supabase SSR cookies or a bearer access token. `src/app/actions/reminders.ts` contains authenticated reminder CRUD, snooze, completion, and related-record persistence.

## Shared components and integration paths

- `src/components/Calendar.tsx`: month, week, and agenda views; date selection and month navigation.
- `src/components/UpcomingPanel.tsx`: 3-day/7-day/month/all filters, mark-done, snooze, and reminder edit links.
- `src/components/SelectedDayPanel.tsx`: selected-day occurrences and mark-done.
- `src/components/people/PeopleTable.tsx`: search, relationship/gender filters, and five sort modes.
- `src/components/subscriptions/SubscriptionsTable.tsx` and `src/components/tasks/TasksTable.tsx`: searchable lists and category-specific summary/actions.
- `src/components/forms/NotificationPrefs.tsx`: email, push, Telegram, and in-app preferences, lead-time choices, custom time, and day offsets. Defaults are held in localStorage and merged with global settings.
- `src/components/ui/Modal.tsx`, `CustomSelect.tsx`, `CustomCheckbox.tsx`, and `ResilientBrandImage.tsx`: reusable modal, inputs, and image fallback.
- Supabase SSR/client utilities are in `src/utils/supabase/`; list/dashboard views use Supabase Realtime subscriptions.
- FCM uses `src/lib/firebase-client.ts`, `src/lib/fcm.ts`, the service-worker route, and `notification_channels` records.
- Telegram token encryption/masking uses `src/lib/encryption.ts` and `src/lib/telegram.ts`.
- Other external services referenced by screens/routes: Nager.Date (public holidays), Brandfetch (subscription logos), Cloudinary (avatars), Resend (email test), Telegram Bot API, Firebase Cloud Messaging, and Supabase Edge Functions `dispatch-reminder` and `dispatch-nudge`.

## Authentication and authorization boundary

`src/utils/supabase/middleware.ts` refreshes the SSR session and redirects signed-out requests to `/login`, except for login/auth/legal/API paths. API routes are excluded from this middleware matcher and must enforce their own authorization. Most account, Telegram, notification, contact, channel-test, and calendar-token handlers call `getAuthenticatedUser`; the Cloudinary upload handler does not.
