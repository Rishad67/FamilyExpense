# Family Expense Ledger PWA

Expense-only shared family ledger for 2–3 users. Currency: BDT.

## Data model
Only two domain tables:
- `members(id, name)`
- `expenses(id, description, for_member_id, category, amount, date)`

`for_member_id` references a member. A NULL value means **General (whole family)**. Category is plain text, not a separate table.

## Setup
1. Create a Supabase project: https://supabase.com
2. In Authentication → Users, create one shared family email/password account.
3. Run all of `schema.sql` in Supabase SQL Editor.
4. In Project Settings → API (or Connect), copy the Project URL and anon/publishable key.
5. Put those values in `app.js` as `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
6. Run locally with `python -m http.server 8000`, then visit http://localhost:8000.
7. Deploy this folder to Cloudflare Pages or another HTTPS static host. Install from the browser as a PWA.

## Security
The database permits authenticated users only. Because the family shares one login, every person with the credentials has equal access to add and delete records. Never put a service-role/secret key in frontend code. Do not store bank credentials, card numbers, PINs, or other sensitive payment secrets.

## Notes
- Internet is required for database operations. The service worker loads fresh app files when online and falls back to cached files offline; it does not queue offline expenses. The ledger also re-fetches data automatically when you return to the browser tab.
- The current version includes expense entry (single save or queue several via Add to list and save together in one batch), member management, general/member beneficiary, expense filters (from date [default: 10 days ago], to date [default: today], category [default: All categories], member [default: All members & General]), Today / This Week / This Month / This Year analytics, daily average (This Year total divided by days elapsed in the current year) and deletion.
- The four dashboard sections (Expense overview, Expense ledger, Add expense, Add member) are stacked full width and expand/collapse when their header is clicked. Overview is expanded by default; the other three start collapsed.
- Export/backup, editing, category reports and real-time subscriptions are not included yet. Export important records periodically.
- Review Supabase free-tier quotas and inactivity policies before relying on it for long-term records.
