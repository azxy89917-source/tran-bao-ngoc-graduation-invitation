create extension if not exists pgcrypto;

create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  attendance text not null check (attendance in ('attending', 'declined')),
  message text not null default '' check (char_length(message) <= 500),
  created_at timestamptz not null default now()
);

create table if not exists public.rsvp_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.rsvps enable row level security;
alter table public.rsvp_admins enable row level security;

create or replace function public.is_rsvp_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.rsvp_admins
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_rsvp_admin() from public;
grant execute on function public.is_rsvp_admin() to authenticated;

drop policy if exists "Anyone can submit a valid RSVP" on public.rsvps;
create policy "Anyone can submit a valid RSVP"
on public.rsvps
for insert
to anon, authenticated
with check (
  char_length(btrim(name)) between 1 and 80
  and attendance in ('attending', 'declined')
  and char_length(message) <= 500
);

drop policy if exists "Only RSVP admins can read responses" on public.rsvps;
create policy "Only RSVP admins can read responses"
on public.rsvps
for select
to authenticated
using ((select public.is_rsvp_admin()));

revoke all on public.rsvps from anon, authenticated;
grant insert on public.rsvps to anon, authenticated;
grant select on public.rsvps to authenticated;

revoke all on public.rsvp_admins from anon, authenticated;
