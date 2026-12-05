-- WayWil database.
-- Paste this whole file into Supabase: SQL Editor > New query > Run.
-- It is safe to run again: it only adds what is missing.
--
-- Every table has "row level security" on, so people can only see trips
-- they belong to. The app's public key can't get around these rules.

-- ─────────────────────────────────────────────────────────────
-- People
-- ─────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  home_country text not null default '',
  city text not null default '',
  color text not null default '#0B6E69',
  venmo text not null default '',    -- Venmo username, without @
  paypal text not null default '',   -- PayPal.me name
  cashtag text not null default '',  -- Cash App $cashtag, without $
  created_at timestamptz not null default now()
);

-- Make a blank profile for every new account.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  palette text[] := array['#0B6E69','#7B3FA0','#A03A2C','#2D5DA8','#3E7A2A','#B0471A','#5A5A12','#8C2F5F'];
begin
  insert into public.profiles (id, color)
  values (new.id, palette[1 + floor(random() * array_length(palette, 1))::int])
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─────────────────────────────────────────────────────────────
-- Trips and who is on them
-- ─────────────────────────────────────────────────────────────
-- 6-character invite codes, without look-alike letters (no 0/O, 1/I/L).
create or replace function public.new_invite_code()
returns text language sql volatile as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1), '')
  from generate_series(1, 6);
$$;

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  destination text not null,
  kind text not null default 'City',
  currency text not null default 'USD',
  invite_code text not null unique default public.new_invite_code(),
  step int not null default 0 check (step between 0 and 4), -- 0 dates, 1 flights, 2 lodging, 3 costs, 4 finished
  chosen_dates uuid,
  chosen_flight uuid,
  chosen_lodging uuid,
  start_date date,
  end_date date,
  created_by uuid not null references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists public.trip_members (
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('organizer', 'co-organizer', 'member')),
  joined_at timestamptz not null default now(),
  updates_seen_at timestamptz not null default now(),
  primary key (trip_id, user_id)
);

-- Helpers used by the safety rules below.
create or replace function public.is_member(t uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from trip_members where trip_id = t and user_id = auth.uid());
$$;

create or replace function public.is_organizer(t uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from trip_members
    where trip_id = t and user_id = auth.uid() and role in ('organizer', 'co-organizer')
  );
$$;

create or replace function public.shares_trip_with(other uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from trip_members a join trip_members b on a.trip_id = b.trip_id
    where a.user_id = auth.uid() and b.user_id = other
  );
$$;

-- ─────────────────────────────────────────────────────────────
-- Plan: options people vote on (dates, flights, lodging)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.plan_options (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  kind text not null check (kind in ('dates', 'flight', 'lodging')),
  title text not null,
  price numeric(10, 2),             -- flight: per person. lodging: per night per room.
  details jsonb not null default '{}', -- e.g. {"note": "...", "start": "2027-05-11", "end": "2027-05-18", "rooms": 4}
  created_by uuid not null references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists public.plan_votes (
  trip_id uuid not null references public.trips (id) on delete cascade,
  kind text not null check (kind in ('dates', 'flight', 'lodging')),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  option_id uuid not null references public.plan_options (id) on delete cascade,
  primary key (trip_id, kind, user_id)
);

-- ─────────────────────────────────────────────────────────────
-- Chat, reactions and polls
-- ─────────────────────────────────────────────────────────────
create table if not exists public.polls (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  created_by uuid not null references auth.users (id) default auth.uid(),
  question text not null,
  closes text not null default '',
  options text[] not null,
  created_at timestamptz not null default now()
);

create table if not exists public.poll_votes (
  poll_id uuid not null references public.polls (id) on delete cascade,
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  option int not null,
  primary key (poll_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null default auth.uid(),
  kind text not null default 'text' check (kind in ('text', 'system', 'poll')),
  body text not null default '',
  poll_id uuid references public.polls (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists messages_trip_time on public.messages (trip_id, created_at);

create table if not exists public.message_reactions (
  message_id uuid not null references public.messages (id) on delete cascade,
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  emoji text not null,
  primary key (message_id, user_id, emoji)
);

-- ─────────────────────────────────────────────────────────────
-- Money: shared bills and paying each other back
-- ─────────────────────────────────────────────────────────────
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  paid_by uuid not null references auth.users (id) default auth.uid(),
  what text not null,
  amount numeric(10, 2) not null check (amount > 0),
  created_at timestamptz not null default now()
);

-- A record that one person paid another back (through Venmo, PayPal, cash...).
-- WayWil never holds the money itself.
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  from_user uuid not null references auth.users (id),
  to_user uuid not null references auth.users (id),
  amount numeric(10, 2) not null check (amount > 0),
  method text not null default 'other',
  recorded_by uuid not null references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────
-- Updates (the bell icon). Filled in automatically by triggers.
-- ─────────────────────────────────────────────────────────────
create table if not exists public.updates (
  id bigint generated always as identity primary key,
  trip_id uuid not null references public.trips (id) on delete cascade,
  icon text not null,
  body text not null,
  created_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────
-- Safety rules (row level security)
-- ─────────────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.trips enable row level security;
alter table public.trip_members enable row level security;
alter table public.plan_options enable row level security;
alter table public.plan_votes enable row level security;
alter table public.polls enable row level security;
alter table public.poll_votes enable row level security;
alter table public.messages enable row level security;
alter table public.message_reactions enable row level security;
alter table public.expenses enable row level security;
alter table public.payments enable row level security;
alter table public.updates enable row level security;

do $$
declare p record;
begin
  -- Start clean so this file can be re-run. Only touches this file's own
  -- tables; rules on any other tables are left alone.
  for p in select policyname, tablename from pg_policies
           where schemaname = 'public'
             and tablename in ('profiles', 'trips', 'trip_members', 'plan_options', 'plan_votes', 'polls',
                               'poll_votes', 'messages', 'message_reactions', 'expenses', 'payments', 'updates') loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- Profiles: see yourself and people you travel with. Edit only yourself.
create policy "see profiles" on public.profiles for select
  using (id = auth.uid() or public.shares_trip_with(id));
create policy "edit own profile" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- Trips: members can see. Organizers can edit. Creating goes through create_trip().
create policy "members see trip" on public.trips for select using (public.is_member(id));
create policy "organizers edit trip" on public.trips for update
  using (public.is_organizer(id)) with check (public.is_organizer(id));

create policy "members see members" on public.trip_members for select using (public.is_member(trip_id));
create policy "update own membership" on public.trip_members for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "leave trip" on public.trip_members for delete using (user_id = auth.uid());

-- Plan options: any member can suggest one; the person who added it can remove it.
create policy "members see options" on public.plan_options for select using (public.is_member(trip_id));
create policy "members add options" on public.plan_options for insert
  with check (public.is_member(trip_id) and created_by = auth.uid());
create policy "remove own options" on public.plan_options for delete
  using (created_by = auth.uid() or public.is_organizer(trip_id));

-- Votes: one per person per step, and only your own.
create policy "members see votes" on public.plan_votes for select using (public.is_member(trip_id));
create policy "cast own vote" on public.plan_votes for insert
  with check (public.is_member(trip_id) and user_id = auth.uid()
              and exists (select 1 from plan_options o where o.id = option_id and o.trip_id = plan_votes.trip_id and o.kind = plan_votes.kind));
create policy "change own vote" on public.plan_votes for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.is_member(trip_id)
              and exists (select 1 from plan_options o where o.id = option_id and o.trip_id = plan_votes.trip_id and o.kind = plan_votes.kind));
create policy "remove own vote" on public.plan_votes for delete using (user_id = auth.uid());

create policy "members see polls" on public.polls for select using (public.is_member(trip_id));
create policy "members add polls" on public.polls for insert
  with check (public.is_member(trip_id) and created_by = auth.uid());

create policy "members see poll votes" on public.poll_votes for select using (public.is_member(trip_id));
create policy "cast own poll vote" on public.poll_votes for insert
  with check (user_id = auth.uid() and exists (select 1 from polls where id = poll_id and trip_id = poll_votes.trip_id and public.is_member(trip_id)));
create policy "change own poll vote" on public.poll_votes for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "remove own poll vote" on public.poll_votes for delete using (user_id = auth.uid());

-- Chat: members read; you can only post as yourself, and only plain messages or polls.
create policy "members read chat" on public.messages for select using (public.is_member(trip_id));
create policy "members post" on public.messages for insert
  with check (
    public.is_member(trip_id) and user_id = auth.uid()
    and (
      (kind = 'text' and poll_id is null)
      or (kind = 'poll' and exists (select 1 from polls where id = poll_id and polls.trip_id = messages.trip_id))
    )
  );
create policy "delete own message" on public.messages for delete using (user_id = auth.uid());

create policy "members see reactions" on public.message_reactions for select using (public.is_member(trip_id));
create policy "react as yourself" on public.message_reactions for insert
  with check (user_id = auth.uid() and exists (select 1 from messages where id = message_id and trip_id = message_reactions.trip_id and public.is_member(trip_id)));
create policy "remove own reaction" on public.message_reactions for delete using (user_id = auth.uid());

-- Bills: members add bills they paid. Payments: record ones you are part of.
create policy "members see bills" on public.expenses for select using (public.is_member(trip_id));
create policy "add bills you paid" on public.expenses for insert
  with check (public.is_member(trip_id) and paid_by = auth.uid());
create policy "remove own bills" on public.expenses for delete
  using (paid_by = auth.uid() or public.is_organizer(trip_id));

create policy "members see payments" on public.payments for select using (public.is_member(trip_id));
create policy "record your payments" on public.payments for insert
  with check (
    public.is_member(trip_id) and recorded_by = auth.uid()
    and auth.uid() in (from_user, to_user) and from_user <> to_user
  );
create policy "undo payments you recorded" on public.payments for delete using (recorded_by = auth.uid());

create policy "members see updates" on public.updates for select using (public.is_member(trip_id));

-- Let signed-in people use the tables (the safety rules above still decide
-- which rows). People who aren't signed in get nothing. Newer Supabase
-- projects don't hand these out automatically, so we do it here.
grant usage on schema public to authenticated;
grant select, insert, delete on public.profiles, public.trips, public.trip_members, public.plan_options,
  public.plan_votes, public.polls, public.poll_votes, public.messages, public.message_reactions,
  public.expenses, public.payments, public.updates to authenticated;
grant update on public.plan_votes, public.poll_votes to authenticated;
revoke all on public.profiles, public.trips, public.trip_members, public.plan_options,
  public.plan_votes, public.polls, public.poll_votes, public.messages, public.message_reactions,
  public.expenses, public.payments, public.updates from anon;

-- Limit which columns people can change directly. Everything else
-- (roles, plan steps, invite codes) only changes through the actions below.
revoke update on public.trip_members from anon, authenticated;
grant update (updates_seen_at) on public.trip_members to authenticated;
revoke update on public.trips from anon, authenticated;
grant update (destination, kind, currency) on public.trips to authenticated;
revoke update on public.profiles from anon, authenticated;
grant update (name, home_country, city, color, venmo, paypal, cashtag) on public.profiles to authenticated;

-- ─────────────────────────────────────────────────────────────
-- Actions the app calls (these run with extra rights, carefully)
-- ─────────────────────────────────────────────────────────────

-- Start a trip. You become its organizer.
create or replace function public.create_trip(p_destination text, p_kind text default 'City', p_currency text default 'USD')
returns public.trips language plpgsql security definer set search_path = public as $$
declare t trips;
begin
  if auth.uid() is null then raise exception 'Please sign in first'; end if;
  if coalesce(trim(p_destination), '') = '' then raise exception 'Where are you going?'; end if;
  insert into trips (destination, kind, currency, created_by)
  values (trim(p_destination), coalesce(p_kind, 'City'), upper(coalesce(p_currency, 'USD')), auth.uid())
  returning * into t;
  insert into trip_members (trip_id, user_id, role) values (t.id, auth.uid(), 'organizer');
  insert into messages (trip_id, user_id, kind, body)
  values (t.id, null, 'system', 'Trip to ' || t.destination || ' created');
  return t;
end $$;

-- Join a trip with its 6-letter invite code.
create or replace function public.join_trip(p_code text)
returns public.trips language plpgsql security definer set search_path = public as $$
declare t trips;
begin
  if auth.uid() is null then raise exception 'Please sign in first'; end if;
  select * into t from trips where invite_code = upper(trim(p_code));
  if not found then raise exception 'No trip has that code. Check it and try again.'; end if;
  insert into trip_members (trip_id, user_id) values (t.id, auth.uid())
  on conflict do nothing;
  return t;
end $$;

-- Lock in a step of the plan (organizers only).
create or replace function public.confirm_step(p_trip uuid, p_step int, p_option uuid default null)
returns public.trips language plpgsql security definer set search_path = public as $$
declare
  t trips;
  o plan_options;
  who text;
  label text;
begin
  if not is_organizer(p_trip) then raise exception 'Only the trip organizers can confirm a step.'; end if;
  if p_step < 0 or p_step > 3 then raise exception 'Unknown step'; end if;
  if p_step < 3 then
    select * into o from plan_options where id = p_option and trip_id = p_trip
      and kind = (array['dates', 'flight', 'lodging'])[p_step + 1];
    if not found then raise exception 'Pick an option first.'; end if;
  end if;

  update trips set
    chosen_dates   = case when p_step = 0 then o.id else chosen_dates end,
    chosen_flight  = case when p_step = 1 then o.id else chosen_flight end,
    chosen_lodging = case when p_step = 2 then o.id else chosen_lodging end,
    start_date = case when p_step = 0 then nullif(o.details ->> 'start', '')::date else start_date end,
    end_date   = case when p_step = 0 then nullif(o.details ->> 'end', '')::date else end_date end,
    step = greatest(step, p_step + 1)
  where id = p_trip
  returning * into t;

  select name into who from profiles where id = auth.uid();
  label := case p_step
    when 0 then 'the dates: ' || o.title
    when 1 then 'the flight: ' || o.title
    when 2 then 'where we stay: ' || o.title
    else 'the plan. Everything is set!' end;
  insert into messages (trip_id, user_id, kind, body)
  values (p_trip, null, 'system', coalesce(nullif(who, ''), 'An organizer') || ' confirmed ' || label);
  insert into updates (trip_id, icon, body)
  values (p_trip, (array['calendar', 'airplane', 'bed', 'checkmark-circle'])[p_step + 1],
          'Confirmed ' || label);
  return t;
end $$;

-- Make someone a co-organizer (organizers only).
create or replace function public.set_member_role(p_trip uuid, p_user uuid, p_role text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_organizer(p_trip) then raise exception 'Only organizers can change roles.'; end if;
  if p_role not in ('co-organizer', 'member') then raise exception 'Unknown role'; end if;
  update trip_members set role = p_role
  where trip_id = p_trip and user_id = p_user and role <> 'organizer';
end $$;

-- Delete a whole trip and everything in it: plan, votes, chat, polls,
-- bills and updates. Only the trip's main organizer can do this.
create or replace function public.delete_trip(p_trip uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from trip_members
    where trip_id = p_trip and user_id = auth.uid() and role = 'organizer'
  ) then
    raise exception 'Only the trip''s organizer can delete it.';
  end if;
  delete from trips where id = p_trip;
end $$;

-- ─────────────────────────────────────────────────────────────
-- Automatic updates for the bell icon
-- ─────────────────────────────────────────────────────────────
create or replace function public.make_update()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  j jsonb := to_jsonb(new);
  who text;
  cur text;
begin
  -- Who did it: the sender, payer, or new member.
  select coalesce(nullif(name, ''), 'Someone') into who from profiles
  where id = coalesce((j ->> 'user_id'), (j ->> 'paid_by'), (j ->> 'from_user'))::uuid;
  who := coalesce(who, 'Someone');
  select currency into cur from trips where id = new.trip_id;

  if tg_table_name = 'messages' and j ->> 'kind' = 'text' then
    insert into updates (trip_id, icon, body) values (new.trip_id, 'chatbubbles', who || ' sent a message in the team chat.');
  elsif tg_table_name = 'messages' and j ->> 'kind' = 'poll' then
    insert into updates (trip_id, icon, body) values (new.trip_id, 'stats-chart', who || ' started a poll.');
  elsif tg_table_name = 'expenses' then
    insert into updates (trip_id, icon, body)
    values (new.trip_id, 'wallet', who || ' added “' || (j ->> 'what') || '” (' || (j ->> 'amount') || ' ' || cur || ') to the shared bills.');
  elsif tg_table_name = 'payments' then
    insert into updates (trip_id, icon, body)
    values (new.trip_id, 'cash', who || ' paid back ' || (j ->> 'amount') || ' ' || cur || '.');
  elsif tg_table_name = 'trip_members' then
    insert into updates (trip_id, icon, body) values (new.trip_id, 'person-add', who || ' joined the trip.');
  end if;
  return new;
end $$;

drop trigger if exists updates_on_message on public.messages;
create trigger updates_on_message after insert on public.messages
  for each row execute function public.make_update();
drop trigger if exists updates_on_expense on public.expenses;
create trigger updates_on_expense after insert on public.expenses
  for each row execute function public.make_update();
drop trigger if exists updates_on_payment on public.payments;
create trigger updates_on_payment after insert on public.payments
  for each row execute function public.make_update();
drop trigger if exists updates_on_join on public.trip_members;
create trigger updates_on_join after insert on public.trip_members
  for each row execute function public.make_update();

-- Only these actions may be called by signed-in users.
revoke execute on function public.create_trip(text, text, text) from public, anon;
revoke execute on function public.join_trip(text) from public, anon;
revoke execute on function public.confirm_step(uuid, int, uuid) from public, anon;
revoke execute on function public.set_member_role(uuid, uuid, text) from public, anon;
revoke execute on function public.delete_trip(uuid) from public, anon;
grant execute on function public.create_trip(text, text, text) to authenticated;
grant execute on function public.join_trip(text) to authenticated;
grant execute on function public.confirm_step(uuid, int, uuid) to authenticated;
grant execute on function public.set_member_role(uuid, uuid, text) to authenticated;
grant execute on function public.delete_trip(uuid) to authenticated;
revoke execute on function public.make_update() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ─────────────────────────────────────────────────────────────
-- Live updates: the app hears about changes to these tables instantly.
-- ─────────────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['trips', 'trip_members', 'plan_options', 'plan_votes', 'polls', 'poll_votes',
                           'messages', 'message_reactions', 'expenses', 'payments', 'updates'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
