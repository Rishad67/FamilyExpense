# Family Expense Ledger PWA

Expense-only shared family ledger for 2–3 users. Currency: BDT (৳).
Built with **React + Vite + Supabase** as an installable PWA.

## Data model
Two domain tables, plus a trash bin:
- `members(id, name)`
- `expenses(id, description, for_member_id, category, amount, date)`
- `trash(...)` — copies of deleted expenses (with `original_id` and `deleted_at`). Deleting an expense moves it here instead of erasing it; it can be restored from the Trash page with its original id and date. Trash holds deleted items for 30 days: entries older than 30 days are cleared automatically the next time the app loads data. Only expenses dated within the last 30 days can be deleted; older ones are protected.
- `descriptions(id, text, category)` — reusable expense descriptions (English or Bengali) per category, managed on the Manage page and picked from the Description dropdown in the Add expense form (filtered by the selected category).

`for_member_id` references a member. A NULL value means **All Members**. Category is plain text, not a separate table.

## Prerequisites
- **Node.js 20+** (or 18.18+) and npm.

## Supabase setup
1. Create a Supabase project: https://supabase.com
2. In Authentication → Users, create one shared family email/password account.
3. Run all of `schema.sql` in Supabase SQL Editor. (Existing projects: re-run it, or run only its last numbered sections, to add the `trash` (section 5) and `descriptions` (section 6) tables; it is safe to re-run.)
4. In Project Settings → API (or Connect), copy the Project URL and anon/publishable key.

## Local development
1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure Supabase credentials (optional if using the fallback values already in `src/lib/supabase.js`):
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Environment variables take precedence over the fallback constants in `src/lib/supabase.js`.
3. Start the dev server (with hot module reload and no service worker):
   ```bash
   npm run dev
   ```
   Open the local URL printed by Vite (default http://localhost:5173).

## Production build & deployment
1. Build static assets into `dist/`:
   ```bash
   npm run build
   ```
2. Test the production build (including the PWA service worker) locally:
   ```bash
   npm run preview
   ```
3. Deploy to Cloudflare Pages, Netlify, Vercel, or any HTTPS static host:
   - **Build command:** `npm run build`
   - **Output directory:** `dist`
   - Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the host's environment variables (or rely on the values in `src/lib/supabase.js`).
4. Open the HTTPS URL and install from the browser as a PWA.

## Security
The database permits authenticated users only. Because the family shares one login, every person with the credentials has equal access to add and delete records. Never put a service-role/secret key in frontend code or `VITE_*` variables (they are bundled into client code). Only use the Supabase anon/publishable key. Do not store bank credentials, card numbers, PINs, or other sensitive payment secrets.

## Notes
- Internet is required for database operations. In production builds, the service worker loads fresh app files when online and falls back to cached files offline; it does not queue offline expenses. The service worker is not registered in `npm run dev` so hot reload never serves stale code. The ledger also re-fetches data automatically when you return to the browser tab.
- The current version includes expense entry (single save, or queue several via **Add to list** and save together with **Save all** — the form fully resets to defaults after each **Add to list**), member add/rename (members are never deleted, as expenses may reference them), all-members/member beneficiary, expense filters (from date [default: 10 days ago], to date [default: today], category [default: All Categories], member [default: All Members]), six overview stats — Total Today, Total This Month, Total This Year, Average Daily (This Year total ÷ days elapsed this year), Average Monthly (This Year total ÷ months elapsed this year), and Average Yearly (all-time total ÷ years with recorded expenses) — ledger pagination (20 records per page) with the matching record count and total of all matching entries across all pages shown as two pills in the ledger header, and deletion to Trash with restore.
- The three dashboard sections (Expense overview, Expense ledger, and Add expense) are stacked full width and expand/collapse when their header is clicked. Overview is expanded by default; the other two start collapsed. Trash and Manage are separate pages opened from the top-bar icons (trash badge shows the item count): restore items on Trash, and manage members and per-category descriptions on Manage; go back with the Back button, the active icon, or by clicking the header brand/icon to return home.
- Export/backup, editing, category reports and real-time subscriptions are not included yet. Export important records periodically.
- Review Supabase free-tier quotas and inactivity policies before relying on it for long-term records.
