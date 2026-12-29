-- Family Expense Ledger: exactly two application tables: members and expenses.
-- Run this in Supabase SQL Editor. The shared family login owns all records.
create extension if not exists pgcrypto;

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  name varchar(60) not null check (char_length(trim(name)) between 1 and 60),
  created_at timestamptz not null default now()
);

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

-- General expenses have for_member_id = NULL.
-- Only authenticated users can access data. Do not enable anonymous access.
-- The shared login intentionally gives all family users equal permissions.

-- Enable Row Level Security
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- Grant permissions to authenticated users
GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.members
TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.expenses
TO authenticated;

-- Members access policy
CREATE POLICY "Authenticated users can manage members"
ON public.members
FOR ALL
TO authenticated
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- Expenses access policy
CREATE POLICY "Authenticated users can manage expenses"
ON public.expenses
FOR ALL
TO authenticated
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);