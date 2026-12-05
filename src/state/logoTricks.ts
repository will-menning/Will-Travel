// Which logo tricks you've found by tapping the WayWil logo. Finding them all earns
// the "Logo Trickster" badge. Kept on this device.
import { useSyncExternalStore } from 'react';
import type { Achievement } from '@/data/sample';

export const TRICK_COUNT = 16;
type State = { seen: number[]; earned: string | null };
const KEY = 'waywil:logo-tricks';
let state: State = load();
const listeners = new Set<() => void>();

function load(): State {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    return raw ? { seen: [], earned: null, ...JSON.parse(raw) } : { seen: [], earned: null };
  } catch {
    return { seen: [], earned: null };
  }
}

export function sawTrick(i: number) {
  if (state.seen.includes(i)) return;
  const seen = [...state.seen, i];
  const earned = seen.length >= TRICK_COUNT ? new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : state.earned;
  state = { seen, earned };
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(state));
  } catch {
    // Not important if this can't be saved.
  }
  listeners.forEach((l) => l());
}

/** Tricks not found yet, so the next tap can show something new. */
export const unseenTricks = () => Array.from({ length: TRICK_COUNT }, (_, i) => i).filter((i) => !state.seen.includes(i));

export function useTrickBadge(): Achievement {
  const s = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
  return {
    id: 'trickster',
    name: 'Logo Trickster',
    how: `Tap the WayWil logo to find all ${TRICK_COUNT} of its tricks`,
    icon: 'sparkles',
    category: 'Explore',
    have: Math.min(TRICK_COUNT, s.seen.length),
    need: TRICK_COUNT,
    ...(s.earned ? { earned: s.earned } : {}),
  };
}
