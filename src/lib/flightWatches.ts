// Routes the group is watching for price drops.
// Live mode: saved in the flight_watches table (supabase/flights.sql). A daily
// server check (flight-price-check) records prices and posts drops in Updates.
// Demo mode: kept in the app while it runs.
import { useEffect, useSyncExternalStore } from 'react';
import type { FlightSearch } from './flights';
import { supabase } from './supabase';

export type Watch = FlightSearch & { id: string; startPrice: number; lastPrice: number; lowest: number };

let watches: Watch[] = [];
const listeners = new Set<() => void>();
const set = (w: Watch[]) => {
  watches = w;
  listeners.forEach((l) => l());
};

export const watchId = (s: FlightSearch) => `${s.from}-${s.to}-${s.depart}-${s.return ?? ''}`;

type Row = {
  id: string;
  from_airport: string;
  to_airport: string;
  depart_date: string;
  return_date: string | null;
  last_price: number | null;
  lowest_seen: number | null;
  start_price: number | null;
};

async function load(tripId: string) {
  if (!supabase) return;
  const { data } = await supabase.from('flight_watches').select('*').eq('trip_id', tripId).eq('active', true);
  set(
    ((data ?? []) as Row[]).map((r) => {
      const s = { from: r.from_airport, to: r.to_airport, depart: r.depart_date, return: r.return_date ?? undefined };
      const last = Number(r.last_price ?? 0);
      return { ...s, id: watchId(s), startPrice: Number(r.start_price ?? last), lastPrice: last, lowest: Number(r.lowest_seen ?? last) };
    }),
  );
}

export async function toggleWatch(s: FlightSearch, price: number, tripId?: string) {
  const id = watchId(s);
  const on = watches.some((w) => w.id === id);
  set(on ? watches.filter((w) => w.id !== id) : [...watches, { ...s, id, startPrice: price, lastPrice: price, lowest: price }]);
  if (!supabase || !tripId) return;
  const match = { trip_id: tripId, from_airport: s.from, to_airport: s.to, depart_date: s.depart };
  const { error } = on
    ? await supabase.from('flight_watches').delete().match(match)
    : await supabase.from('flight_watches').insert({ ...match, return_date: s.return ?? null, start_price: price, last_price: price, lowest_seen: price });
  if (error) await load(tripId); // put the list back the way the server has it
}

export function recordPrice(s: FlightSearch, price: number) {
  const id = watchId(s);
  if (!watches.some((w) => w.id === id)) return;
  set(watches.map((w) => (w.id === id ? { ...w, lastPrice: price, lowest: Math.min(w.lowest, price) } : w)));
}

export function useWatches(tripId?: string) {
  useEffect(() => {
    if (tripId) load(tripId);
  }, [tripId]);
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => watches,
  );
}
