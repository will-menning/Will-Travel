-- Friends list. Safe to run more than once.
-- Run in the Supabase SQL editor after supabase/schema.sql.
--
-- Each person keeps their own list of friends they travel with. Only you
-- can see, add, change, or remove the friends on your list.

create table if not exists public.friends (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  home_country text not null default '',
  city text not null default '',
  note text not null default '',          -- e.g. "college roommate", "loves window seats"
  color text not null default '#0B6E69',
  created_at timestamptz not null default now()
);

create index if not exists friends_owner_idx on public.friends (owner_id);

alter table public.friends enable row level security;

drop policy if exists "see own friends" on public.friends;
create policy "see own friends" on public.friends for select to authenticated using (owner_id = auth.uid());
drop policy if exists "add own friends" on public.friends;
create policy "add own friends" on public.friends for insert to authenticated with check (owner_id = auth.uid());
drop policy if exists "edit own friends" on public.friends;
create policy "edit own friends" on public.friends for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "remove own friends" on public.friends;
create policy "remove own friends" on public.friends for delete to authenticated using (owner_id = auth.uid());

grant select, insert, delete on public.friends to authenticated;
grant update (name, home_country, city, note, color) on public.friends to authenticated;
