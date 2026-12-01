# Cairn

Cairn helps you get through your day **without pressure**, relying on cues ("after lunch", "when I get
home") rather than fixed times. Like a cairn on a trail, it marks the way without telling you how fast
to walk.

## Philosophy

- **No pressure**: no red, no guilt, no streaks, no chains of dependent tasks.
- **Generic**: every feature is a reusable setting. Nothing about anyone's habits is hard-coded.
- **Same app everywhere**: identical features on mobile and desktop.

## Features (planned)

- **Item library**: each item (a task to check off or a block to start) exists once.
- **Day profiles**: a selection of items with per-profile settings (minimum or bonus, order, cue).
  A typical week assigns a profile to each day.
- **Today**: "minimum day" gauge, checklist, bonus items, one-off tasks, carousel of blocks
  (start / pause / finish, timer, note when finishing).
- **Notes on completion**: any item can ask for a note (one or more free fields).
- **Capture**: an inbox to jot something down in 2 seconds. Each line leaves through one of three
  exits: today, a date, or done. A planned task left undone goes back to the Capture; it is never
  postponed automatically.
- **Week**: stats, notes, and a text summary to paste into an AI assistant (no API call).

## Roadmap

- **v0.1**: usable every day (items, profiles, Today, Capture).
- **v0.2**: week view and AI export.
- **v0.3**: desktop layouts and public release.

## Stack

React + Vite + TypeScript (strict), installable PWA (`vite-plugin-pwa`), React Router, Supabase
(Postgres with Row Level Security, magic link auth), CSS Modules with design tokens, ESLint, Prettier,
Vitest + Testing Library.

## Getting started

Requirements: Node `^22.22.2` or `>=24.15`, npm, a free [Supabase](https://supabase.com) account.

1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/BlindCapt/Cairn.git
   cd Cairn
   npm install
   ```
2. Create a new Supabase project.
3. In the Supabase **SQL Editor**, run the content of `supabase/migrations/0001_init.sql`.
4. Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
   (Project Settings > API). Never use the `service_role` key.
5. Start the app:
   ```bash
   npm run dev
   ```

### Magic link sign-in in local development

In Supabase, **Authentication → URL Configuration → Redirect URLs** must contain
`http://localhost:5173/**`, otherwise the link in the email does not bring you back to the app.

The built-in Supabase email service sends only a few emails per hour: if you hit the limit, wait or
configure your own SMTP server (Authentication → Emails → SMTP Settings).

## Deploy

The app is a static SPA, deployed on [Vercel](https://vercel.com) (free plan, automatic deployment on
every push). `vercel.json` rewrites every route to `index.html`, so links such as `/capture` work when
opened directly.

1. On Vercel, **Add New → Project** and import the GitHub repository. The Vite preset is detected
   (build command `npm run build`, output directory `dist`).
2. In **Settings → Environment Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
   (same values as `.env.local`), then deploy. They are read at build time: redeploy after changing
   them.
3. In Supabase, **Authentication → URL Configuration**:
   - **Site URL**: your Vercel URL, e.g. `https://your-app.vercel.app`;
   - **Redirect URLs**: `https://your-app.vercel.app/**` and `http://localhost:5173/**`.
4. Open the Vercel URL on Android with Chrome, sign in, then **Add to Home screen** / **Install app**.

## Scripts

| Script              | Description                                                                    |
| ------------------- | ------------------------------------------------------------------------------ |
| `npm run dev`       | Start the dev server                                                           |
| `npm run build`     | Type-check and build for production                                            |
| `npm run preview`   | Serve the production build                                                     |
| `npm run lint`      | Run ESLint                                                                     |
| `npm run format`    | Format files with Prettier                                                     |
| `npm run typecheck` | Run the TypeScript compiler without emitting                                   |
| `npm test`          | Run the tests once                                                             |
| `npm run test:sql`  | Run the database tests in a throwaway Postgres (requires Docker)               |
| `npm run db:types`  | Generate `src/types/database.ts` (set your project ID in `package.json` first) |

## License

[MIT](LICENSE) © BlindCapt
