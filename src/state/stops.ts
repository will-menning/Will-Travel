// Trip stops added from the map (dropped pins). Kept on this device for now;
// they move to the backend with the rest of the trip plan later.
import { useSyncExternalStore } from 'react';
import type { LatLng } from '@/data/mapData';

export type Stop = { id: string; name: string; position: LatLng; addedAt: string };

const KEY = 'waywil:map-stops';
let stops: Stop[] = load();
const listeners = new Set<() => void>();

function load(): Stop[] {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    return raw ? (JSON.parse(raw) as Stop[]) : [];
  } catch {
    return [];
  }
}

function set(next: Stop[]) {
  stops = next;
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(next));
  } catch {
    // Not important if this can't be saved.
  }
  listeners.forEach((l) => l());
}

export function addStop(name: string, position: LatLng): Stop {
  const stop = { id: Math.random().toString(36).slice(2, 10), name: name.trim() || 'Dropped pin', position, addedAt: new Date().toISOString() };
  set([...stops, stop]);
  return stop;
}

export function removeStop(id: string) {
  set(stops.filter((s) => s.id !== id));
}

export function useStops(): Stop[] {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => stops,
    () => stops,
  );
}
