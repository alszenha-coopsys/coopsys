-- 1) Minimal profiles contract (run once)
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('platform_admin', 'admin', 'viewer')),
  client_id uuid null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_user_id_idx on public.profiles (user_id);
create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_client_id_idx on public.profiles (client_id);

-- 2) Minimal RLS for self-read (run once, can be tightened later)
alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
on public.profiles
for select
to authenticated
using (auth.uid() = user_id);

-- 3) Create first platform admin profile (run after auth user exists)
-- Replace the email in the where clause with the real bootstrap email.
insert into public.profiles (user_id, role, client_id)
select id, 'platform_admin', null
from auth.users
where email = 'owner@yourdomain.com'
on conflict (user_id) do update
set role = excluded.role,
    client_id = excluded.client_id,
    updated_at = now();

