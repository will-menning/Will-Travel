// Your friends list: add, edit, and remove the people you travel with.
// Live mode keeps it in the Supabase `friends` table (supabase/friends.sql).
// Demo mode keeps it in memory, starting from the sample friends.
import { useCallback, useEffect, useState } from 'react';
import { FRIENDS, MEMBERS } from '@/data/sample';
import { supabase } from '@/lib/supabase';
import { useTrip } from '@/state/TripStore';

export type Friend = { id: string; name: string; country: string; city: string; note: string; color: string };
export type FriendFields = Omit<Friend, 'id' | 'color'>;

export const FRIEND_COLORS = ['#0B6E69', '#7B3FA0', '#A03A2C', '#2D5DA8', '#3E7A2A', '#B0471A', '#5A5A12', '#8C2F5F'];
const pickColor = () => FRIEND_COLORS[Math.floor(Math.random() * FRIEND_COLORS.length)];
const uid = () => Math.random().toString(36).slice(2, 10);

/* eslint-disable @typescript-eslint/no-explicit-any */
const toFriend = (r: any): Friend => ({
  id: r.id,
  name: r.name,
  country: r.home_country ?? '',
  city: r.city ?? '',
  note: r.note ?? '',
  color: r.color ?? '#0B6E69',
});
const clean = (f: FriendFields): FriendFields => ({ name: f.name.trim(), country: f.country.trim(), city: f.city.trim(), note: f.note.trim() });
const toRow = (f: FriendFields) => ({ name: f.name.trim(), home_country: f.country.trim(), city: f.city.trim(), note: f.note.trim() });

// Demo list lives outside React so it survives leaving and coming back to the screen.
let demoList: Friend[] = [
  ...MEMBERS.filter((m) => ['maya', 'priya'].includes(m.id)),
  ...FRIENDS.filter((f) => f.id === 'omar'),
].map((m) => ({ id: m.id, name: m.name, country: m.country, city: m.city ?? '', note: '', color: m.color }));
const demoListeners = new Set<(f: Friend[]) => void>();
const setDemo = (next: Friend[]) => {
  demoList = next;
  demoListeners.forEach((l) => l(next));
};

const byName = (a: Friend, b: Friend) => a.name.localeCompare(b.name);

function fail(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export function useFriends() {
  const { mode } = useTrip();
  const live = mode === 'live' && !!supabase;
  const sb = supabase!;
  const [friends, setFriends] = useState<Friend[]>(live ? [] : demoList);
  const [loading, setLoading] = useState(live);

  const load = useCallback(async () => {
    if (!live) return;
    const { data, error } = await sb.from('friends').select('*').order('name');
    setLoading(false);
    fail(error);
    setFriends((data ?? []).map(toFriend));
  }, [live, sb]);

  useEffect(() => {
    if (live) {
      load().catch(() => setLoading(false));
      return;
    }
    setFriends(demoList);
    demoListeners.add(setFriends);
    return () => {
      demoListeners.delete(setFriends);
    };
  }, [live, load]);

  const add = async (f: FriendFields) => {
    if (live) {
      fail((await sb.from('friends').insert({ ...toRow(f), color: pickColor() })).error);
      await load();
    } else {
      setDemo([...demoList, { id: uid(), ...clean(f), color: pickColor() }].sort(byName));
    }
  };

  const update = async (id: string, f: FriendFields) => {
    if (live) {
      fail((await sb.from('friends').update(toRow(f)).eq('id', id)).error);
      await load();
    } else {
      setDemo(demoList.map((x) => (x.id === id ? { ...x, ...clean(f) } : x)).sort(byName));
    }
  };

  const remove = async (id: string) => {
    if (live) {
      fail((await sb.from('friends').delete().eq('id', id)).error);
      setFriends((xs) => xs.filter((x) => x.id !== id));
    } else {
      setDemo(demoList.filter((x) => x.id !== id));
    }
  };

  return { friends: [...friends].sort(byName), loading, add, update, remove, live };
}
