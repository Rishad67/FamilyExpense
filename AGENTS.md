# AGENTS.md

## Project
- Family expense ledger PWA built with **React 18 + Vite 6** (`package.json` + npm) and `@supabase/supabase-js` from npm.
- Currency/domain: BDT (`৳`); this app tracks household expenses only.
- No TypeScript, lint, or test runner is configured.

## Commands
- Install deps: `npm install` (Node.js 20+ recommended).
- Dev server (HMR, no service worker): `npm run dev` → `http://localhost:5173`.
- Production build: `npm run build` → static output in `dist/`.
- Preview production build (service worker active): `npm run preview`.
- Verify changes with `npm run build` and in a browser against Supabase.
- DB setup is manual: run `schema.sql` in Supabase SQL Editor; create the shared family auth user in Supabase Authentication.

## Architecture (read these first)
- `index.html`: Vite entry HTML (`#root` container, loads `/src/main.jsx`).
- `src/main.jsx`: mounts `<App />`, imports `styles.css`, and registers `public/sw.js` **only when `import.meta.env.PROD`**.
- `src/App.jsx`: top-level state and orchestration — auth session, `members`/`expenses` data loading, ledger `filters` (`defaultFilters()`), `openSections` (overview `true`, others `false`), toast notifications, CRUD handlers, visibilitychange auto-refresh, and section order: Overview → Expense ledger → Add expense → Members.
- `src/components/`:
  - `Section.jsx`: controlled `<details>` wrapper (`e.preventDefault()` on summary click + `onToggle`). Keep `<details>` controlled via this component.
  - `OverviewSection.jsx`: two groups of 3 stats — **Totals** (Today / This Month / This Year), and **Averages** (Daily = This Year ÷ days elapsed this year / Monthly = This Year ÷ months elapsed this year / Yearly = all-time total ÷ years with recorded expenses).
  - `LedgerSection.jsx`: From/To/Category/Member filters (`"all"` and `"general"` values) and expense list with delete.
  - `ExpenseFormSection.jsx`: local form state (`defaultExpenseForm()`) and local batch `drafts` state. **Add to list** queues a row and resets **all** form fields via `defaultExpenseForm()` (date back to today). **Save** submits queued drafts plus any filled-in form row in one `insert(rows)` batch. Unmounting on logout discards unsaved drafts.
  - `AddMemberSection.jsx`: header titled **Members** with `.member-list` chips in the summary header (`afterTitle`); form inside section body.
  - `Header.jsx`, `AuthView.jsx`: top bar and shared family sign-in form.
- `src/lib/supabase.js`: Supabase client. Reads `import.meta.env.VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` with fallback constants so the app runs without `.env`.
- `src/lib/constants.js`: `CATEGORIES` array, `money`, `today`, date helpers, `defaultFilters()`, `defaultExpenseForm()`. Update category order/content here.
- `src/styles.css`: all CSS (class names match original design; keep class names in components aligned with it).
- `public/sw.js`, `public/manifest.webmanifest`, `public/icon.svg`: copied verbatim to `dist/` during `vite build`.
- `schema.sql`: executable DB source of truth (tables, indexes, RLS, grants/policies).

## Data & security constraints
- Domain model is intentionally small: only `members` and `expenses` tables.
- `expenses.for_member_id` is nullable; `NULL` means **All Members**. Preserve this meaning in UI, filters (`"general"` vs `"all"`), and queries.
- Categories are hardcoded in `src/lib/constants.js` (`CATEGORIES`), not a DB table.
- App uses a shared family Supabase email/password login; authenticated users have equal CRUD access by design.
- Frontend must use only Supabase project URL + anon/publishable key (`VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` or fallback in `src/lib/supabase.js`). Never add a service-role/secret key to code or `VITE_*` env vars.
- Do not add storage/flows for bank credentials, card numbers, PINs, or other sensitive payment secrets.

## PWA / operational gotchas
- `public/sw.js` uses network-first with `fetch(..., { cache: "no-cache" })` for same-origin GETs plus cache fallback (`SHELL` precaches `./`, `./index.html`, `./manifest.webmanifest`, `./icon.svg`; Vite's hashed JS/CSS bundles are cached at runtime on first fetch). `skipWaiting`/`clients.claim` are enabled and scoped cache deletion only removes `family-expense-shell-` caches. It does **not** queue offline expense writes.
- `src/main.jsx` intentionally registers the SW only in production builds and reloads the page once on `controllerchange` (when an existing SW is replaced) so new versions apply automatically; preserve that pairing if editing SW registration.
- When changing cached assets or shell behavior, bump `CACHE` in `public/sw.js` and keep the `SHELL` list accurate.
- After a user previously ran the old vanilla app on the same origin, old clients reload via `controllerchange` when the new SW activates.
- `schema.sql` currently contains duplicated RLS/GRANT/policy statements near the end; check for conflicts before extending it and keep the final policy intent clear.
- README is the only product/setup doc; update it when setup, security, or user-visible behavior changes.
