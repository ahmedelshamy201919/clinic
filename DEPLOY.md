# Clinic app — deploy state (18 Dec 2026)

## Stage 1 (18 Dec 2026, evening)
- New tables applied to the live project: `procedures`, `inv_items`, `inv_moves`, `proc_materials`,
  `cash_moves`, `audit_log` (docs/schema-stage1.sql). Purely additive; no existing row was touched.
- Audit is written by a DB trigger (`audit_row`) on every data table, with before/after JSON and the
  actor's email from `profiles`; the app only has SELECT on `audit_log`.
- Stock is the sum of `inv_moves`; a visit or a finished plan step inserts a negative `use` move
  through `proc_materials`.

Live: https://ahmedelshamy201919.github.io/clinic/
Repo: https://github.com/ahmedelshamy201919/clinic (public)

- `main` = built site (GitHub Pages, branch + root). `source` = project code.
- Database: Supabase project `el-shamy-clinic`, ref `cjzvofqlxvqdmjiaxnpx`, region Central EU (Frankfurt),
  free tier, owned by the account signed in with GitHub `ahmedelshamy201919`.
  URL `https://cjzvofqlxvqdmjiaxnpx.supabase.co`, publishable key in the build env (public by design).
- Access: three accounts (accounts mode, built with `VITE_AUTH=accounts`). Anonymous callers are denied
  on every table (401, grants revoked). Roles live in `public.profiles.role` and are enforced by RLS:
  `doctor` has everything; `secretary` has everything on patients/visits/appts/pays and read-only
  `clinic_settings` (insert/update/delete refused for them at the database, verified).
- Logins: `ahmedelshamy201919@gmail.com` (doctor), `reception1`, `reception2` (secretaries, resolved to
  `<name>@elshamy.clinic`). Passwords are in the owner's vault only.
- Accounts applied schema: docs/schema-accounts.sql. The earlier open-link schema is docs/schema-open.sql.
- Schema actually applied: docs/schema-open.sql (matches what is live).
- No patient data in the repo, and the site is `noindex`.
- Supabase free projects pause after a long idle period; if the app shows a load error, check the project
  is not paused in the dashboard.

Redeploy: `npm run build` with the two env vars, push `dist/` to `main`, project to `source`.
A GitHub token is needed for the push; none is stored (tokens were deleted after each use).
