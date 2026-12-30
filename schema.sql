-- Family Expense Ledger: members and expenses, plus trash (deleted expenses kept
-- for 30 days after deletion, then cleared; restorable in that window).
-- Run this whole file in the Supabase SQL Editor: every statement is idempotent,
-- so it is safe to re-run at any time. On an existing project you may also run
-- only section 5 (Trash) or section 6 (Descriptions) to add those tables.

-- ============================================================
-- 1. Extensions
-- ============================================================
create extension if not exists pgcrypto;

-- ============================================================
-- 2. Members table
-- ============================================================
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  name varchar(60) not null check (char_length(trim(name)) between 1 and 60),
  created_at timestamptz not null default now()
);

-- ============================================================
-- 3. Expenses table
-- ============================================================
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  description text not null check (char_length(trim(description)) between 1 and 200),
  for_member_id uuid null references public.members(id) on delete set null,
  category varchar(60) not null check (char_length(trim(category)) between 1 and 60),
  amount numeric(12,2) not null check (amount > 0),
  date date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists expenses_date_idx on public.expenses(date desc);
create index if not exists expenses_for_member_idx on public.expenses(for_member_id);

-- ============================================================
-- 4. Row level security, policies and grants (members, expenses)
-- ============================================================
alter table public.members enable row level security;
alter table public.expenses enable row level security;

drop policy if exists "shared family account manages members" on public.members;
create policy "shared family account manages members" on public.members
for all to authenticated using (auth.uid() is not null)
with check (auth.uid() is not null);

drop policy if exists "shared family account manages expenses" on public.expenses;
create policy "shared family account manages expenses" on public.expenses
for all to authenticated using (auth.uid() is not null)
with check (auth.uid() is not null);

-- Remove the duplicate-named policies created by older versions of this file.
drop policy if exists "Authenticated users can manage members" on public.members;
drop policy if exists "Authenticated users can manage expenses" on public.expenses;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.members
TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.expenses
TO authenticated;

-- Expenses with for_member_id = NULL are for All Members.
-- Only authenticated users can access data. Do not enable anonymous access.
-- The shared login intentionally gives all family users equal permissions.

-- ============================================================
-- 5. Trash table (new) — run this section alone on existing projects
-- ============================================================
create extension if not exists pgcrypto;

create table if not exists public.trash (
  id uuid primary key default gen_random_uuid(),
  original_id uuid null,
  description text not null check (char_length(trim(description)) between 1 and 200),
  for_member_id uuid null references public.members(id) on delete set null,
  category varchar(60) not null check (char_length(trim(category)) between 1 and 60),
  amount numeric(12,2) not null check (amount > 0),
  date date not null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz not null default now()
);

create index if not exists trash_deleted_at_idx on public.trash(deleted_at desc);

alter table public.trash enable row level security;

drop policy if exists "shared family account manages trash" on public.trash;
create policy "shared family account manages trash" on public.trash
for all to authenticated using (auth.uid() is not null)
with check (auth.uid() is not null);

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.trash
TO authenticated;

-- ============================================================
-- 6. Descriptions table (new) — run this section alone on existing projects
--    Reusable expense descriptions (English or Bengali text) per category,
--    picked from a dropdown in the Add expense form.
-- ============================================================
create extension if not exists pgcrypto;

create table if not exists public.descriptions (
  id uuid primary key default gen_random_uuid(),
  text varchar(200) not null check (char_length(trim(text)) between 1 and 200),
  category varchar(60) not null check (char_length(trim(category)) between 1 and 60)
);

create unique index if not exists descriptions_category_text_idx
on public.descriptions(category, text);

alter table public.descriptions enable row level security;

drop policy if exists "shared family account manages descriptions" on public.descriptions;
create policy "shared family account manages descriptions" on public.descriptions
for all to authenticated using (auth.uid() is not null)
with check (auth.uid() is not null);

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.descriptions
TO authenticated;
