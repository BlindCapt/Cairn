# Architecture

Technical decisions and conventions. Short version: `CLAUDE.md`.

## Why a PWA

- One codebase for Android (installed from Chrome) and desktop: mobile / PC feature parity comes for free.
- No app store or native toolchain, automatic updates.
- Manifest shortcuts give native-like entry points (e.g. **Quick capture** → `/capture?quick=1`).
- Offline: app shell only for now (precached by Workbox). Supabase API responses are never cached by the
  service worker. Offline data sync is out of scope.

## Why Supabase

- Managed Postgres with **Row Level Security**: the browser queries the database directly with the
  public anon key, and RLS ensures each user only sees their own rows. No backend to run.
- **Magic link** auth: no passwords to manage.
- SQL migrations versioned in `supabase/migrations/`, TypeScript types generated from the schema.
- Logic that must run atomically lives in Postgres functions (e.g. `return_overdue_captures`).

Rules: every table has `user_id` + "own rows" RLS policies; migrations are numbered and never edited
once applied; the `service_role` key never appears in client code or in the repo.

## Feature-based organisation

```
src/app        entry point, router, providers, layout
src/features   one folder per feature: today, week, capture, profiles, items, blocks, auth, settings
src/shared     generic code (ui, lib, hooks, styles), never imports from features
src/types      generated database types
```

- A feature owns its pages, components, hooks, queries and styles, and exposes a public API in `index.ts`.
- Code moves to `shared/` only when it is generic and used by at least two features.
- `blocks` has no route: it powers the block carousel in Today. `auth` owns `/login`. `settings` owns
  `/settings` (account, sign out, app version). `week` has no route until v0.2 (its tab is hidden).

## Data access (TanStack Query)

- Only `features/<feature>/api.ts` files call `supabase`. Components use hooks (`useItems`, …) built on
  TanStack Query; business rules live in pure functions (`features/<feature>/domain.ts`).
- The client (`src/shared/lib/queryClient.ts`) refetches on focus and on reconnect (the database is the
  source of truth), retries **queries** at most twice and only for network / unknown errors, and never
  retries **mutations** silently: the user sees the failure and retries. Writes use optimistic updates
  with rollback.
- **Query keys**: `[feature, entity, ...params]`, with the local day **last** for day-scoped data, e.g.
  `['items', 'list']`, `['today', 'checks', '2026-12-01']`. When the local day changes with the app open,
  `TodayProvider` invalidates every query.
- Forms (create / edit in a sheet) wait for the server and keep the input on failure; one-tap actions
  (archive, restore, delete, check…) are optimistic with rollback. After an item changes, every query is
  invalidated, since profiles and Today display items.
- Shared test helpers: `src/test/queryWrapper.tsx` (query client + toasts), `src/test/factories.ts`
  (rows), and `vi.mock('./api')` to stand in for the data layer of a feature.
- A request rejected because the session is no longer valid (`classifyError(error) === 'auth'`) signs
  out on this device; the route guard then shows `/login`.

## Errors

- `src/shared/lib/errors.ts` is the single place where technical errors become French text:
  `classifyError` (network, auth, permission, conflict, invalid, not_found, unknown), `toUserMessage`,
  `isRetryableError`, `isUniqueViolation` (a unique constraint means "already done": treat as success
  and reload).
- Screens show `ErrorState` (calm message + « Réessayer »), never raw messages, never red.
- `ErrorBoundary` (outside the router) and the routes' `errorElement` show a full-screen « Recharger ».
- Offline at startup with an expired token, supabase-js cannot refresh the session but keeps it in
  storage: `AuthProvider` exposes `startupError` and the guard shows a calm screen with « Réessayer »
  (retried automatically on `online`) instead of the login page. `INITIAL_SESSION` events are ignored:
  the initial state comes from `getSession()`, which also reports the network error.

## Shared UI kit

- `src/shared/ui/` holds every generic component (§5.4 of the MVP plan). One component per use:
  one bottom sheet, one confirmation dialog, one toast system.
- `BottomSheet` and `ConfirmDialog` use the native `<dialog>` with `showModal()` (`useModalDialog`):
  the browser traps focus, makes the page inert and handles Escape (as a `cancel` event, turned into
  `onClose`). Focus goes to the element marked `data-autofocus`, then back to the trigger on close.
  jsdom has no modal dialog support: `src/test/setup.ts` adds a minimal stand-in for tests.
- Keyboard on mobile: `interactive-widget=resizes-content` (viewport meta) makes Chrome Android
  shrink the layout when the keyboard opens; the sheet also follows `visualViewport` elsewhere and
  scrolls the focused field into view. Sheet actions go in its `footer`, always above the keyboard.
- Toasts: `ToastProvider` + `useToast().showToast({ message, action })`, one at a time, polite live
  region, 5 s (`TOAST_DURATION`), paused while hovered or focused.
- Colors stored as data (day profile colors) come from `src/shared/styles/palette.ts`, not from
  `tokens.css`, because the database stores their hex codes.
- **Settings → « Vérifier l'affichage des composants »** (`/settings/components`) shows the kit on a
  real device (keyboard in a sheet, gestures, toasts). Nothing is saved there.

## No hard-coded habits

Every behaviour is a parameter stored in the user's data (asks for a note, note fields, counts toward
the minimum day, cue…). If code seems to need `if (item.name === ...)`, it needs a setting instead.

## Dates and "today"

- "Today" is always the user's **local** calendar date, computed on the client with `toLocalISODate()`
  (`src/shared/lib/dates.ts`) as `YYYY-MM-DD`.
- It is **passed explicitly** to the server, e.g. `supabase.rpc('return_overdue_captures', { today })`.
  The database never decides what today is (`now()`, `current_date`): it runs in UTC.
- Never use `toISOString()` to get a date: it converts to UTC and can shift the day.
- Day-level data uses `date` columns; `timestamptz` is only for events (block start / end).
- In React, read the day with `useToday()` (`src/shared/hooks`). `TodayProvider` checks the local date
  every minute and when the app comes back to the foreground; on a new day it invalidates every query,
  and `useReturnOverdueCaptures(userId, today)` runs again.
- French formatting lives in `src/shared/lib/dates.ts` (`formatLongDate`, `formatRelativeDay` →
  « Hier », « Demain », « Lun. 30 nov. »). Day arithmetic (`addDays`, `isoWeekday`) works on local noon,
  so clock changes never shift a day.
- Overdue tasks are never moved forward automatically: they go back to the Capture.

## Styling

- CSS Modules per component; global CSS only in `src/shared/styles/`.
- All design values are CSS variables in `tokens.css`, so a redesign touches one file.
- The manifest cannot read CSS variables: `vite.config.ts` duplicates `--color-accent` and `--color-bg`. Keep them in sync.
- App icons (SVG + PNG, including maskable) are generated by `scripts/generate_icons.py` (Python + Pillow), which uses the same two colors.
- No red, no alarming states. Mobile first: bottom nav, top nav from 768 px.

## Tests and CI

- Vitest + Testing Library (jsdom, `TZ=Europe/Paris`, fake clock for anything time-dependent).
  Supabase is never called from Vitest: tests mock `@/shared/lib/supabase` (`src/test/mockSupabase.ts`)
  or the feature's `api.ts`.
- Database tests: `supabase/tests/*.sql`, run by `scripts/test_sql.sh` on a throwaway Postgres 16 with a
  minimal `auth` stub (`supabase/tests/setup/`), every migration, then each test file. Locally:
  `npm run test:sql` (Docker). Every new migration comes with its tests.
- CI (`.github/workflows/ci.yml`), on every push and pull request: `npm ci` → lint → typecheck → test →
  build, plus the database tests in a `postgres:16` service container.
