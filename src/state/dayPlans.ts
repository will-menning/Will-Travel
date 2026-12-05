// Your own plans for each day of a trip (time, what, where, and who it's for).
// Kept on this device for now; they move to the backend with the rest of the trip later.
import { useSyncExternalStore } from 'react';

export type DayPlan = {
  id: string;
  tripId: string;
  date: string; // 2027-05-11
  time: string; // "7:30 PM", or "" for any time
  title: string;
  where: string;
  who: 'everyone' | 'me';
};

const KEY = 'waywil:day-plans';
let plans: DayPlan[] = load();
const listeners = new Set<() => void>();

function load(): DayPlan[] {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    return raw ? (JSON.parse(raw) as DayPlan[]) : [];
  } catch {
    return [];
  }
}

function set(next: DayPlan[]) {
  plans = next;
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(next));
  } catch {
    // Not important if this can't be saved.
  }
  listeners.forEach((l) => l());
}

export function saveDayPlan(p: Omit<DayPlan, 'id'> & { id?: string }) {
  const clean = { ...p, title: p.title.trim(), time: p.time.trim(), where: p.where.trim() };
  if (p.id) set(plans.map((x) => (x.id === p.id ? { ...x, ...clean, id: p.id! } : x)));
  else set([...plans, { ...clean, id: Math.random().toString(36).slice(2, 10) }]);
}

export function removeDayPlan(id: string) {
  set(plans.filter((p) => p.id !== id));
}

export function useDayPlans(): DayPlan[] {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => plans,
    () => plans,
  );
}

/** Sort key so "9:00 AM" comes before "7:30 PM", and plans without a time go first. */
export function timeOrder(time: string) {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(time.trim());
  if (!m) return -1;
  return ((Number(m[1]) % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0)) * 60 + Number(m[2]);
}
