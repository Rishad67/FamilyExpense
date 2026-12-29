# AGENTS.md

## Project
- Static family expense ledger PWA (no build, no package manager, no test/lint toolchain).
- Stack: plain `index.html` + ES module `app.js` + `sw.js` + `manifest.webmanifest`; Supabase JS is loaded from CDN in `app.js`.
- Currency/domain: BDT (`৳`); this app tracks household expenses only.

## Commands
- Run locally (per README): `python -m http.server 8000` then open `http://localhost:8000`.
- No automated test/lint/typecheck commands are configured. Verify changes manually in a browser against a configured Supabase project.
- DB setup is manual: run `schema.sql` in Supabase SQL Editor; create the shared family auth user in Supabase Authentication.

## Architecture (read these first)
- `app.js`: all app state, Supabase client/config, data loading, rendering, form handlers, and service-worker registration.
- `index.html`: markup + inline CSS + element IDs/hooks used by `app.js` (keep IDs in sync when editing UI).
- `schema.sql`: executable DB source of truth (tables, indexes, RLS, grants/policies).
- `sw.js`: app-shell cache only; `manifest.webmanifest`/`icon.svg` are PWA assets.

## Data & security constraints
- Domain model is intentionally small: only `members` and `expenses` tables.
- `expenses.for_member_id` is nullable; `NULL` means **General (whole family)**. Preserve this meaning in UI, filters, and queries.
- Categories are hardcoded in `app.js` (`categories` array), not a DB table.
- App uses a shared family Supabase email/password login; authenticated users have equal CRUD access by design.
- Frontend must use only Supabase project URL + anon/publishable key (`SUPABASE_URL`/`SUPABASE_ANON_KEY` in `app.js`). Never add a service-role/secret key.
- Do not add storage/flows for bank credentials, card numbers, PINs, or other sensitive payment secrets.

## PWA / operational gotchas
- Service worker uses network-first with `cache: "no-cache"` for same-origin GETs plus cache fallback (`SHELL` in `sw.js`, `skipWaiting`/`clients.claim` enabled, registered with `updateViaCache: "none"`); it does **not** queue offline expense writes. Network/Supabase is required for data operations.
- `app.js` intentionally reloads the page once on `controllerchange` (when an existing SW is replaced) so new versions apply automatically; preserve that pairing if editing SW registration.
- When changing cached assets or shell behavior, bump `CACHE` in `sw.js` and keep the `SHELL` list accurate.
- `schema.sql` currently contains duplicated RLS/GRANT/policy statements near the end; check for conflicts before extending it and keep the final policy intent clear.
- README is the only product/setup doc; update it when setup, security, or user-visible behavior changes.
