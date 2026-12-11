# Web Route Inventory

Snapshot: baseline `preview` at `46a4aad`, current `feat/web-material3-expressive-rewrite` at `32f7249`, inspected 2026-12-12. The current tree has 24 page files; `preview` has 23 and the archived previous `main` UI has 22. Every previous page path is still present. `/settings/appearance` and `/holidays/[id]/edit` are additional page routes. Source inventory only; this does not verify route rendering.

| Route | Main behavior |
|---|---|
| / | Authenticated dashboard, counts, quick add, calendar, upcoming, complete/snooze |
| /login | Public password, Google OAuth, magic link |
| /terms, /privacy | Public legal content |
| /settings | Authenticated defaults/timezone, integrations, account/session |
| /settings/appearance | Local theme/preferences |
| /people | List/search/filter/sort/realtime |
| /people/new | Create profile/avatar/preferences |
| /people/[id] | Detail/edit/delete |
| /people/[id]/edit | Edit profile/avatar/preferences |
| /subscriptions | List/search/sort/realtime |
| /subscriptions/new | Brand search, renewal, amount/currency/cycle, notifications |
| /subscriptions/[id] | Detail/edit/delete |
| /subscriptions/[id]/edit | Edit subscription/preferences |
| /tasks | List/search/completion/realtime |
| /tasks/new | Icon/due time/recurrence/notes/preferences |
| /tasks/[id] | Detail/edit/delete |
| /tasks/[id]/edit | Edit task/recurrence |
| /holidays | Public holiday browser and custom-event link |
| /holidays/new | Custom yearly reminder |
| /holidays/[id]/edit | Edit custom event and notification preferences |
| /templates | Create/apply/delete templates |
| /notifications | Upcoming/missed/in-app/read actions |
| /search | Debounced reminder search |

Other handlers: /auth/callback; /firebase-messaging-sw.js; error.tsx and not-found.tsx.

API route files (13): POST /api/auth/check-email; GET/POST/DELETE /api/settings/telegram; POST/PUT /api/settings/telegram/chat-id; POST /api/channels/[channel]/test; POST /api/notifications/read; DELETE /api/account; GET /api/account/export; POST /api/account/import; POST /api/contacts/import; POST /api/cloudinary/upload; GET/POST /api/calendar/feed-url; GET /api/calendar/feed/[token]; GET /api/cron/keep-alive.

Shared areas: AppShell; Calendar/UpcomingPanel/SelectedDayPanel; notification/form controls; category tables; Modal/ResilientBrandImage; AppearanceProvider/theme utility; reminder actions; Supabase SSR/client; auth helper; FCM. Preview history also deleted /api/logo-resolve when Brandfetch moved to direct lookup.

Most authenticated interactions and error/retry states are untested; see INTERACTION_MATRIX.md.
