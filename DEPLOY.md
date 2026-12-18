# Clinic app — deploy state (18 Dec 2026)

Live: https://ahmedelshamy201919.github.io/clinic/
Repo: https://github.com/ahmedelshamy201919/clinic (public)

- `main` = built site (served by GitHub Pages, branch + root).
- `source` = full project source.
- Source of truth for the code also lives here: /workspace/clinic-standalone (persistent).
- No database is connected. `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are empty, so the app opens the
  login screen and refuses to log anyone in, with a button that opens device-only mode.
- `docs/schema.sql` is the ready schema + RLS for the day a Supabase project exists.

Redeploy: `npm run build`, then push `dist/` to `main` and the project to `source`.
A GitHub token is needed for the push; none is stored anywhere (the deploy token was deleted after use).
