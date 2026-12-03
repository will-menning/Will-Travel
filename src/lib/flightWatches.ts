// Routes the group is watching for price drops.
// For now this lives in the app while it runs. Once the backend is merged,
// watches save to the flight_watches table (supabase/flights.sql) and a daily
// server check (flight-price-check) records prices and flags drops.
import { useSyncExternalStore } from 'react';
import type { FlightSearch } from './flights';

export type Watch = FlightSearch & { id: string; startPrice: number; lastPrice: number; lowest: number };

let watches: Watch[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const watchId = (s: FlightSearch) => `${s.from}-${s.to}-${s.depart}-${s.return ?? ''}`;

export function toggleWatch(s: FlightSearch, price: number) {
  const id = watchId(s);
  watches = watches.some((w) => w.id === id)
    ? watches.filter((w) => w.id !== id)
    : [...watches, { ...s, id, startPrice: price, lastPrice: price, lowest: price }];
  emit();
}

export function recordPrice(s: FlightSearch, price: number) {
  const id = watchId(s);
  if (!watches.some((w) => w.id === id)) return;
  watches = watches.map((w) => (w.id === id ? { ...w, lastPrice: price, lowest: Math.min(w.lowest, price) } : w));
  emit();
}

export function useWatches() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => watches,
  );
}
