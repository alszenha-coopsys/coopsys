-- Tenant bootstrap phase 1
-- Scope only:
-- 1) create client (tenant organization)
-- 2) create pending invite for first tenant admin
-- Explicitly NOT creating profiles or memberships here.

create extension if not exists pgcrypto;

-- Helper used by RLS to allow only platform admins.
create or replace function public.is_platform_admin()
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.profiles p
    where p.user_id = auth.uid()
      and p.role = 'platform_admin'
  );
$$;

-- CLIENTS (tenant organizations)
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists clients_name_idx on public.clients (name);

-- INVITES (for first tenant admin, status pending)
create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  first_name text not null,
  last_name text not null,
  email text not null,
  role text not null check (role in ('admin', 'viewer')),
  token text not null unique,
  status text not null check (status in ('pending', 'accepted', 'revoked', 'expired')) default 'pending',
  invited_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists invites_client_id_idx on public.invites (client_id);
create index if not exists invites_email_idx on public.invites (email);
create index if not exists invites_status_idx on public.invites (status);

-- RLS
alter table public.clients enable row level security;
alter table public.invites enable row level security;

drop policy if exists "clients_platform_admin_select" on public.clients;
create policy "clients_platform_admin_select"
on public.clients
for select
to authenticated
using (public.is_platform_admin());

drop policy if exists "clients_platform_admin_insert" on public.clients;
create policy "clients_platform_admin_insert"
on public.clients
for insert
to authenticated
with check (public.is_platform_admin());

drop policy if exists "invites_platform_admin_select" on public.invites;
create policy "invites_platform_admin_select"
on public.invites
for select
to authenticated
using (public.is_platform_admin());

drop policy if exists "invites_platform_admin_insert" on public.invites;
create policy "invites_platform_admin_insert"
on public.invites
for insert
to authenticated
with check (public.is_platform_admin());

