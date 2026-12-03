-- Flight price watching. Safe to run more than once.
-- Run in the Supabase SQL editor after supabase/schema.sql.

create table if not exists flight_watches (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  created_by uuid default auth.uid(), -- who started watching
  from_airport text not null,         -- e.g. BOS
  to_airport text not null,           -- e.g. LIS
  depart_date date not null,
  return_date date,
  target_price numeric,               -- optional: tell us when it gets this low
  start_price numeric,
  last_price numeric,
  lowest_seen numeric,
  last_change numeric default 0,
  alert_pending boolean default false,
  last_checked_at timestamptz,
  active boolean default true,
  created_at timestamptz default now()
);

-- Older copies of this table: add columns added later.
alter table flight_watches add column if not exists start_price numeric;

create table if not exists flight_price_points (
  id bigint generated always as identity primary key,
  watch_id uuid references flight_watches(id) on delete cascade,
  price numeric not null,
  price_level text,
  checked_at timestamptz default now()
);

alter table flight_watches enable row level security;
alter table flight_price_points enable row level security;

-- Only people on the trip can see or add its watches.
drop policy if exists "watches readable" on flight_watches;
create policy "watches readable" on flight_watches for select to authenticated using (public.is_member(trip_id));
drop policy if exists "watches insert" on flight_watches;
create policy "watches insert" on flight_watches for insert to authenticated
  with check (created_by = auth.uid() and public.is_member(trip_id));
drop policy if exists "watches update own" on flight_watches;
create policy "watches update own" on flight_watches for update to authenticated using (created_by = auth.uid());
drop policy if exists "watches delete own" on flight_watches;
create policy "watches delete own" on flight_watches for delete to authenticated using (created_by = auth.uid());
drop policy if exists "price points readable" on flight_price_points;
create policy "price points readable" on flight_price_points for select to authenticated
  using (exists (select 1 from flight_watches w where w.id = watch_id and public.is_member(w.trip_id)));

-- Daily price check at 13:00 UTC (9 AM Boston). Needs the pg_cron and pg_net
-- extensions (Database > Extensions in Supabase). Replace YOUR-PROJECT and
-- YOUR-SERVICE-ROLE-KEY before running this part.
-- select cron.schedule('flight-price-check', '0 13 * * *', $$
--   select net.http_post(
--     url := 'https://YOUR-PROJECT.supabase.co/functions/v1/flight-price-check',
--     headers := '{"Authorization": "Bearer YOUR-SERVICE-ROLE-KEY"}'::jsonb
--   );
-- $$);
