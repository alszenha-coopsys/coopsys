-- SAFE RECONCILIATION MIGRATION
-- Goal: align existing DB to tenant-bootstrap phase 1 (client + invite only)
-- Notes:
-- - Idempotent and defensive where possible.
-- - Does NOT create projects.
-- - Does NOT create invited user's profile/membership.
-- - If public.projects exists, this migration ignores it.

begin;

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- PROFILES RECONCILIATION (only what is needed for platform-admin checks)
-- ---------------------------------------------------------------------

-- Ensure public.profiles exists (expected to already exist).
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null,
  client_id uuid null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Ensure user_id exists even if older schema used id.
alter table public.profiles
  add column if not exists user_id uuid;

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'id'
  ) then
    -- Copy legacy id -> user_id when possible.
    execute '
      update public.profiles
      set user_id = id::uuid
      where user_id is null
        and id is not null
    ';
  end if;
exception
  when others then
    raise notice 'profiles.id -> profiles.user_id copy skipped: %', sqlerrm;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and conname = 'profiles_user_id_fkey'
  ) then
    alter table public.profiles
      add constraint profiles_user_id_fkey
      foreign key (user_id) references auth.users(id) on delete cascade not valid;
  end if;
end $$;

-- Harmonize older role values if they exist.
update public.profiles
set role = 'admin'
where role in ('tenant_admin', 'tenant_owner');

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and conname = 'profiles_role_phase1_check'
  ) then
    alter table public.profiles
      add constraint profiles_role_phase1_check
      check (role in ('platform_admin', 'admin', 'viewer')) not valid;
  end if;
end $$;

create unique index if not exists profiles_user_id_uidx on public.profiles (user_id);
create index if not exists profiles_role_idx on public.profiles (role);

-- ---------------------------------------------------------------------
-- HELPER FUNCTION
-- ---------------------------------------------------------------------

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

-- ---------------------------------------------------------------------
-- CLIENTS RECONCILIATION
-- ---------------------------------------------------------------------

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.clients add column if not exists name text;
alter table public.clients add column if not exists created_by uuid;
alter table public.clients add column if not exists created_at timestamptz;
alter table public.clients add column if not exists updated_at timestamptz;

-- If old schema used client_name, copy it to name when name is null/blank.
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'clients'
      and column_name = 'client_name'
  ) then
    execute '
      update public.clients
      set name = client_name
      where (name is null or btrim(name) = '''')
        and client_name is not null
    ';
  end if;
exception
  when others then
    raise notice 'clients.client_name -> clients.name copy skipped: %', sqlerrm;
end $$;

alter table public.clients alter column created_at set default now();
alter table public.clients alter column updated_at set default now();

update public.clients
set created_at = now()
where created_at is null;

update public.clients
set updated_at = now()
where updated_at is null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.clients'::regclass
      and conname = 'clients_created_by_fkey'
  ) then
    alter table public.clients
      add constraint clients_created_by_fkey
      foreign key (created_by) references auth.users(id) not valid;
  end if;
end $$;

create index if not exists clients_name_idx on public.clients (name);
create index if not exists clients_created_by_idx on public.clients (created_by);

-- Apply NOT NULL only when data is already compliant.
do $$
begin
  if not exists (select 1 from public.clients where name is null or btrim(name) = '') then
    alter table public.clients alter column name set not null;
  else
    raise notice 'clients.name has null/blank rows, NOT NULL not applied.';
  end if;
end $$;

do $$
begin
  if not exists (select 1 from public.clients where created_at is null) then
    alter table public.clients alter column created_at set not null;
  else
    raise notice 'clients.created_at has null rows, NOT NULL not applied.';
  end if;
end $$;

do $$
begin
  if not exists (select 1 from public.clients where updated_at is null) then
    alter table public.clients alter column updated_at set not null;
  else
    raise notice 'clients.updated_at has null rows, NOT NULL not applied.';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- INVITES RECONCILIATION
-- ---------------------------------------------------------------------

create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  first_name text not null,
  last_name text not null,
  email text not null,
  role text not null,
  token text not null,
  status text not null default 'pending',
  invited_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.invites add column if not exists client_id uuid;
alter table public.invites add column if not exists first_name text;
alter table public.invites add column if not exists last_name text;
alter table public.invites add column if not exists email text;
alter table public.invites add column if not exists role text;
alter table public.invites add column if not exists token text;
alter table public.invites add column if not exists status text;
alter table public.invites add column if not exists invited_by uuid;
alter table public.invites add column if not exists created_at timestamptz;
alter table public.invites add column if not exists updated_at timestamptz;

alter table public.invites alter column created_at set default now();
alter table public.invites alter column updated_at set default now();
alter table public.invites alter column status set default 'pending';

update public.invites
set created_at = now()
where created_at is null;

update public.invites
set updated_at = now()
where updated_at is null;

update public.invites
set status = 'pending'
where status is null or btrim(status) = '';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.invites'::regclass
      and conname = 'invites_client_id_fkey'
  ) then
    alter table public.invites
      add constraint invites_client_id_fkey
      foreign key (client_id) references public.clients(id) on delete cascade not valid;
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.invites'::regclass
      and conname = 'invites_invited_by_fkey'
  ) then
    alter table public.invites
      add constraint invites_invited_by_fkey
      foreign key (invited_by) references auth.users(id) not valid;
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.invites'::regclass
      and conname = 'invites_role_phase1_check'
  ) then
    alter table public.invites
      add constraint invites_role_phase1_check
      check (role in ('admin', 'viewer')) not valid;
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.invites'::regclass
      and conname = 'invites_status_phase1_check'
  ) then
    alter table public.invites
      add constraint invites_status_phase1_check
      check (status in ('pending', 'accepted', 'revoked', 'expired')) not valid;
  end if;
end $$;

create index if not exists invites_client_id_idx on public.invites (client_id);
create index if not exists invites_email_idx on public.invites (email);
create index if not exists invites_status_idx on public.invites (status);
create index if not exists invites_invited_by_idx on public.invites (invited_by);

-- Add unique token index only if current data allows it.
do $$
begin
  if exists (
    select 1
    from public.invites
    where token is not null
    group by token
    having count(*) > 1
  ) then
    raise notice 'invites.token has duplicates, unique index skipped.';
  else
    execute 'create unique index if not exists invites_token_uidx on public.invites (token)';
  end if;
end $$;

-- Apply NOT NULL only when data is already compliant.
do $$
begin
  if not exists (select 1 from public.invites where client_id is null) then
    alter table public.invites alter column client_id set not null;
  else
    raise notice 'invites.client_id has null rows, NOT NULL not applied.';
  end if;
end $$;

do $$
begin
  if not exists (select 1 from public.invites where email is null or btrim(email) = '') then
    alter table public.invites alter column email set not null;
  else
    raise notice 'invites.email has null/blank rows, NOT NULL not applied.';
  end if;
end $$;

do $$
begin
  if not exists (select 1 from public.invites where role is null or btrim(role) = '') then
    alter table public.invites alter column role set not null;
  else
    raise notice 'invites.role has null/blank rows, NOT NULL not applied.';
  end if;
end $$;

do $$
begin
  if not exists (select 1 from public.invites where token is null or btrim(token) = '') then
    alter table public.invites alter column token set not null;
  else
    raise notice 'invites.token has null/blank rows, NOT NULL not applied.';
  end if;
end $$;

do $$
begin
  if not exists (select 1 from public.invites where status is null or btrim(status) = '') then
    alter table public.invites alter column status set not null;
  else
    raise notice 'invites.status has null/blank rows, NOT NULL not applied.';
  end if;
end $$;

do $$
begin
  if not exists (select 1 from public.invites where created_at is null) then
    alter table public.invites alter column created_at set not null;
  else
    raise notice 'invites.created_at has null rows, NOT NULL not applied.';
  end if;
end $$;

do $$
begin
  if not exists (select 1 from public.invites where updated_at is null) then
    alter table public.invites alter column updated_at set not null;
  else
    raise notice 'invites.updated_at has null rows, NOT NULL not applied.';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- RLS + POLICIES (phase 1 only: platform_admin create/list)
-- ---------------------------------------------------------------------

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

grant select, insert on public.clients to authenticated;
grant select, insert on public.invites to authenticated;

commit;

