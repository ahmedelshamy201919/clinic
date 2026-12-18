# Clinic app — deploy state (18 Dec 2026)

Live: https://ahmedelshamy201919.github.io/clinic/
Repo: https://github.com/ahmedelshamy201919/clinic (public)

- `main` = built site (GitHub Pages, branch + root). `source` = project code.
- Database: Supabase project `el-shamy-clinic`, ref `cjzvofqlxvqdmjiaxnpx`, region Central EU (Frankfurt),
  free tier, owned by the account signed in with GitHub `ahmedelshamy201919`.
  URL `https://cjzvofqlxvqdmjiaxnpx.supabase.co`, publishable key in the build env (public by design).
- Access: open link. Tables have RLS on with permissive policies for `anon`, so anyone with the URL can
  read and write. `profiles` is unreachable with the public key (401).
- Optional access code: `update public.clinic_settings set access_code = '...' where id = 'main';`
  Empty = open door. Soft gate only; real restriction is `VITE_AUTH=accounts` (code path kept in src/auth.ts,
  schema in docs/schema.sql).
- Schema actually applied: docs/schema-open.sql (matches what is live).
- No patient data in the repo, and the site is `noindex`.
- Supabase free projects pause after a long idle period; if the app shows a load error, check the project
  is not paused in the dashboard.

Redeploy: `npm run build` with the two env vars, push `dist/` to `main`, project to `source`.
A GitHub token is needed for the push; none is stored (tokens were deleted after each use).
