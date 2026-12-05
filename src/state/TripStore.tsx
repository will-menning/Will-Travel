// One place that holds the app's data while it runs.
//
// Two modes:
//  • Live: when the backend is connected (see BACKEND.md), everything is
//    saved to Supabase and shared with the group instantly.
//  • Demo: with no backend, the app runs on the sample Lisbon trip and
//    nothing is saved.
// Screens don't need to know which mode is on. They call useTrip().
import type { RealtimeChannel, Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { FRIENDS } from '@/data/sample';
import { backendConfigured, supabase } from '@/lib/supabase';
import {
  DEMO_ME,
  demoChat,
  demoExpenses,
  demoMembers,
  demoOptions,
  demoPolls,
  demoTrip,
  demoUpdates,
} from './demo';
import type { ChatMessage, Expense, OptionKind, Payment, Person, PlanOption, Poll, Trip, Update } from './types';

export type { ChatMessage, Expense, OptionKind, Payment, Person, PlanOption, Poll, Trip, Update } from './types';

export type StepStatus = 'done' | 'current' | 'locked';
export const STEP_NAMES = ['Dates', 'Flights', 'Lodging', 'Costs'] as const;
export const STEP_KINDS: OptionKind[] = ['dates', 'flight', 'lodging'];

export type ProfileFields = Pick<Person, 'name' | 'country' | 'city' | 'venmo' | 'paypal' | 'cashtag'>;
export type NewOption = { title: string; price: number | null; details: PlanOption['details'] };

type TripState = {
  mode: 'demo' | 'live';
  ready: boolean; // false while checking whether someone is signed in
  signedIn: boolean;
  me: Person | null;
  myId: string;
  myName: string;
  needsProfile: boolean;
  trips: Trip[];
  trip: Trip | null;
  members: Person[];
  options: PlanOption[];
  chat: ChatMessage[];
  polls: Poll[];
  updates: Update[];
  expenses: Expense[];
  payments: Payment[];
  steps: StepStatus[];
  isOrganizer: boolean;
  memberById: (id: string | null | undefined) => Person | undefined;

  // Signing in
  sendCode: (email: string) => Promise<void>;
  verifyCode: (email: string, code: string) => Promise<void>;
  signInDemo: (name?: string) => void;
  signOut: () => Promise<void>;
  saveProfile: (p: ProfileFields) => Promise<void>;

  // Trips
  createTrip: (destination: string, kind: string, currency: string) => Promise<void>;
  joinTrip: (code: string) => Promise<void>;
  selectTrip: (id: string) => void;
  deleteTrip: (id: string) => Promise<void>;
  isMainOrganizer: boolean;

  // Plan
  addOption: (kind: OptionKind, o: NewOption) => Promise<void>;
  removeOption: (id: string) => Promise<void>;
  vote: (kind: OptionKind, optionId: string) => Promise<void>;
  confirmStep: (index: number, optionId?: string | null) => Promise<void>;

  // Chat
  sendMessage: (text: string) => Promise<void>;
  react: (messageId: string, emoji: string) => Promise<void>;
  createPoll: (question: string, options: string[], closes: string) => Promise<void>;
  votePoll: (pollId: string, option: number) => Promise<void>;

  // Money
  addExpense: (what: string, amount: number) => Promise<void>;
  removeExpense: (id: string) => Promise<void>;
  recordPayment: (from: string, to: string, amount: number, method: string) => Promise<void>;

  markUpdatesRead: () => Promise<void>;
};

const TripContext = createContext<TripState | null>(null);

const uid = () => Math.random().toString(36).slice(2, 10);
const nowIso = () => new Date().toISOString();
const SAVED_TRIP_KEY = 'waywil:current-trip';

function readSavedTrip(): string | null {
  try {
    return globalThis.localStorage?.getItem(SAVED_TRIP_KEY) ?? null;
  } catch {
    return null;
  }
}
function saveTrip(id: string) {
  try {
    globalThis.localStorage?.setItem(SAVED_TRIP_KEY, id);
  } catch {
    // Not important if this can't be saved.
  }
}

// ─── Turning database rows into app shapes ────────────────────────────────
/* eslint-disable @typescript-eslint/no-explicit-any */
const toTrip = (r: any): Trip => ({
  id: r.id,
  destination: r.destination,
  kind: r.kind,
  currency: r.currency,
  inviteCode: r.invite_code,
  step: r.step,
  chosen: { dates: r.chosen_dates, flight: r.chosen_flight, lodging: r.chosen_lodging },
  startDate: r.start_date,
  endDate: r.end_date,
});
const toPerson = (r: any, role?: string): Person => ({
  id: r.id,
  name: r.name || 'New traveler',
  country: r.home_country ?? '',
  city: r.city ?? '',
  color: r.color ?? '#0B6E69',
  role: role as Person['role'],
  venmo: r.venmo ?? '',
  paypal: r.paypal ?? '',
  cashtag: r.cashtag ?? '',
});

function fail(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export function TripProvider({ children }: { children: ReactNode }) {
  const live = backendConfigured && !!supabase;
  const sb = supabase!;

  const [ready, setReady] = useState(!live);
  const [session, setSession] = useState<Session | null>(null);
  const [demoSignedIn, setDemoSignedIn] = useState(false);
  const [me, setMe] = useState<Person | null>(null);
  const [profileBlank, setProfileBlank] = useState(false);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [tripId, setTripId] = useState<string | null>(null);
  const [members, setMembers] = useState<Person[]>([]);
  const [options, setOptions] = useState<PlanOption[]>([]);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [polls, setPolls] = useState<Poll[]>([]);
  const [updates, setUpdates] = useState<Update[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  const myId = live ? session?.user.id ?? '' : DEMO_ME;
  const trip = trips.find((t) => t.id === tripId) ?? null;

  // ─── Live: sign-in state ───────────────────────────────────────────────
  useEffect(() => {
    if (!live) return;
    sb.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [live, sb]);

  // ─── Live: load my profile and my trips ────────────────────────────────
  const loadMine = useCallback(async () => {
    if (!live || !session) return;
    const userId = session.user.id;
    const [{ data: prof }, { data: rows }] = await Promise.all([
      sb.from('profiles').select('*').eq('id', userId).maybeSingle(),
      sb.from('trip_members').select('role, trips(*)').eq('user_id', userId).order('joined_at', { ascending: false }),
    ]);
    if (prof) {
      setMe(toPerson(prof));
      setProfileBlank(!String(prof.name ?? '').trim());
    }
    const list = (rows ?? []).map((r: any) => toTrip(r.trips)).filter(Boolean);
    setTrips(list);
    setTripId((cur) => {
      if (cur && list.some((t) => t.id === cur)) return cur;
      const saved = readSavedTrip();
      return list.find((t) => t.id === saved)?.id ?? list[0]?.id ?? null;
    });
  }, [live, session, sb]);

  useEffect(() => {
    if (!live) return;
    if (session) loadMine();
    else {
      setMe(null);
      setProfileBlank(false);
      setTrips([]);
      setTripId(null);
    }
  }, [live, session, loadMine]);

  // ─── Live: load everything for the current trip ────────────────────────
  const loadTrip = useCallback(
    async (id: string) => {
      if (!live || !session) return;
      const [t, mem, opt, votes, msg, reacts, pol, pvotes, exp, pay, upd] = await Promise.all([
        sb.from('trips').select('*').eq('id', id).maybeSingle(),
        sb.from('trip_members').select('user_id, role, updates_seen_at').eq('trip_id', id),
        sb.from('plan_options').select('*').eq('trip_id', id).order('created_at'),
        sb.from('plan_votes').select('*').eq('trip_id', id),
        sb.from('messages').select('*').eq('trip_id', id).order('created_at', { ascending: false }).limit(300),
        sb.from('message_reactions').select('*').eq('trip_id', id),
        sb.from('polls').select('*').eq('trip_id', id),
        sb.from('poll_votes').select('*').eq('trip_id', id),
        sb.from('expenses').select('*').eq('trip_id', id).order('created_at'),
        sb.from('payments').select('*').eq('trip_id', id).order('created_at'),
        sb.from('updates').select('*').eq('trip_id', id).order('created_at', { ascending: false }).limit(50),
      ]);
      if (t.data) setTrips((ts) => ts.map((x) => (x.id === id ? toTrip(t.data) : x)));
      else if (!t.error) {
        // The trip is gone (an organizer deleted it). Refresh the list of trips.
        await loadMine();
        return;
      }

      const memRows = mem.data ?? [];
      const ids = memRows.map((m: any) => m.user_id);
      const { data: profs } = ids.length ? await sb.from('profiles').select('*').in('id', ids) : { data: [] as any[] };
      setMembers(
        memRows.map((m: any) => {
          const p = (profs ?? []).find((x: any) => x.id === m.user_id) ?? { id: m.user_id };
          return toPerson(p, m.role);
        }),
      );
      const seenAt = memRows.find((m: any) => m.user_id === session.user.id)?.updates_seen_at ?? nowIso();

      setOptions(
        (opt.data ?? []).map((o: any) => ({
          id: o.id,
          kind: o.kind,
          title: o.title,
          price: o.price == null ? null : Number(o.price),
          details: o.details ?? {},
          createdBy: o.created_by,
          votes: (votes.data ?? []).filter((v: any) => v.option_id === o.id).map((v: any) => v.user_id),
        })),
      );

      setChat(
        (msg.data ?? [])
          .slice()
          .reverse()
          .map((m: any) => {
            const reactions: Record<string, string[]> = {};
            for (const r of (reacts.data ?? []).filter((x: any) => x.message_id === m.id)) {
              (reactions[r.emoji] ??= []).push(r.user_id);
            }
            return { id: m.id, kind: m.kind, from: m.user_id, text: m.body, at: m.created_at, pollId: m.poll_id, reactions };
          }),
      );

      setPolls(
        (pol.data ?? []).map((p: any) => ({
          id: p.id,
          by: p.created_by,
          question: p.question,
          closes: p.closes,
          options: (p.options as string[]).map((name, i) => ({
            name,
            voters: (pvotes.data ?? []).filter((v: any) => v.poll_id === p.id && v.option === i).map((v: any) => v.user_id),
          })),
        })),
      );

      setExpenses((exp.data ?? []).map((e: any) => ({ id: e.id, what: e.what, amount: Number(e.amount), paidBy: e.paid_by, at: e.created_at })));
      setPayments(
        (pay.data ?? []).map((p: any) => ({ id: p.id, from: p.from_user, to: p.to_user, amount: Number(p.amount), method: p.method, at: p.created_at })),
      );
      setUpdates(
        (upd.data ?? []).map((u: any) => ({ id: String(u.id), icon: u.icon, text: u.body, at: u.created_at, unread: u.created_at > seenAt })),
      );
    },
    [live, session, sb, loadMine],
  );

  // Reload the trip whenever anyone in the group changes something.
  const reloadTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!live || !session || !tripId) return;
    saveTrip(tripId);
    loadTrip(tripId);
    const reload = () => {
      if (reloadTimer.current) clearTimeout(reloadTimer.current);
      reloadTimer.current = setTimeout(() => loadTrip(tripId), 250);
    };
    let ch: RealtimeChannel = sb.channel(`trip:${tripId}`);
    for (const table of ['trip_members', 'plan_options', 'plan_votes', 'polls', 'poll_votes', 'messages', 'message_reactions', 'expenses', 'payments', 'updates']) {
      ch = ch.on('postgres_changes', { event: '*', schema: 'public', table, filter: `trip_id=eq.${tripId}` }, reload);
    }
    ch = ch.on('postgres_changes', { event: '*', schema: 'public', table: 'trips', filter: `id=eq.${tripId}` }, reload);
    // Load once more after connecting, in case something changed in between.
    ch.subscribe((status) => {
      if (status === 'SUBSCRIBED') reload();
    });
    return () => {
      if (reloadTimer.current) clearTimeout(reloadTimer.current);
      sb.removeChannel(ch);
    };
  }, [live, session, tripId, loadTrip, sb]);

  // ─── Demo: fill in the sample trip on sign-in ──────────────────────────
  const startDemo = useCallback((name?: string) => {
    const people = demoMembers();
    const meDemo = { ...people[0], name: name?.trim() || people[0].name };
    people[0] = meDemo;
    setMe(meDemo);
    setTrips([demoTrip()]);
    setTripId('demo-lisbon');
    setMembers(people);
    setOptions(demoOptions());
    setChat(demoChat());
    setPolls(demoPolls());
    setUpdates(demoUpdates());
    setExpenses(demoExpenses());
    setPayments([]);
    setDemoSignedIn(true);
  }, []);

  // ─── Everything the screens use ────────────────────────────────────────
  const value = useMemo<TripState>(() => {
    const step = trip?.step ?? 0;
    const steps: StepStatus[] = STEP_NAMES.map((_, i) => (i < step ? 'done' : i === step ? 'current' : 'locked'));
    const myRole = members.find((m) => m.id === myId)?.role;
    const memberById = (id: string | null | undefined) => {
      if (!id) return undefined;
      if (id === myId && me) return { ...me, role: myRole };
      return members.find((m) => m.id === id) ?? (live ? undefined : (FRIENDS.find((f) => f.id === id) as Person | undefined));
    };
    const needTrip = () => {
      if (!trip) throw new Error('Pick or create a trip first.');
      return trip;
    };

    return {
      mode: live ? 'live' : 'demo',
      ready,
      signedIn: live ? !!session : demoSignedIn,
      me,
      myId,
      myName: me?.name ?? '',
      needsProfile: live && !!session && profileBlank,
      trips,
      trip,
      members,
      options,
      chat,
      polls,
      updates,
      expenses,
      payments,
      steps,
      isOrganizer: myRole === 'organizer' || myRole === 'co-organizer',
      isMainOrganizer: myRole === 'organizer',
      memberById,

      // ── Signing in ──
      sendCode: async (email) => {
        if (!live) return;
        const { error } = await sb.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
        fail(error);
      },
      verifyCode: async (email, code) => {
        if (!live) return;
        const input = code.trim();
        // Supabase's built-in emails contain a link instead of a code. If someone
        // pastes that link, sign them in with the token inside it.
        const hash = input.match(/[?&]token=([^&\s]+)/)?.[1];
        if (hash) {
          const kind = input.match(/[?&]type=([a-z_]+)/)?.[1];
          const type = kind === 'signup' ? 'signup' : kind === 'invite' ? 'invite' : 'magiclink';
          fail((await sb.auth.verifyOtp({ token_hash: decodeURIComponent(hash), type })).error);
          return;
        }
        const { error } = await sb.auth.verifyOtp({ email: email.trim(), token: input.replace(/\D/g, ''), type: 'email' });
        fail(error);
      },
      signInDemo: (name) => startDemo(name),
      signOut: async () => {
        if (live) await sb.auth.signOut();
        else setDemoSignedIn(false);
      },
      saveProfile: async (p) => {
        if (live) {
          const { error } = await sb
            .from('profiles')
            .update({ name: p.name.trim(), home_country: p.country.trim(), city: p.city.trim(), venmo: p.venmo?.trim() ?? '', paypal: p.paypal?.trim() ?? '', cashtag: p.cashtag?.trim() ?? '' })
            .eq('id', myId);
          fail(error);
          await loadMine();
          if (tripId) await loadTrip(tripId);
        } else {
          setMe((m) => (m ? { ...m, ...p } : m));
          setMembers((ms) => ms.map((m) => (m.id === myId ? { ...m, ...p } : m)));
        }
      },

      // ── Trips ──
      createTrip: async (destination, kind, currency) => {
        if (live) {
          const { data, error } = await sb.rpc('create_trip', { p_destination: destination, p_kind: kind, p_currency: currency });
          fail(error);
          await loadMine();
          setTripId((data as any).id);
        } else {
          const t: Trip = { id: uid(), destination, kind, currency, inviteCode: uid().slice(0, 6).toUpperCase(), step: 0, chosen: { dates: null, flight: null, lodging: null }, startDate: null, endDate: null };
          setTrips((ts) => [t, ...ts]);
          setTripId(t.id);
          setMembers([{ ...me!, role: 'organizer' }]);
          setOptions([]);
          setChat([{ id: uid(), kind: 'system', from: null, text: `Trip to ${destination} created`, at: nowIso(), reactions: {} }]);
          setPolls([]);
          setUpdates([]);
          setExpenses([]);
          setPayments([]);
        }
      },
      joinTrip: async (code) => {
        if (!live) throw new Error('Joining with a code works once the backend is connected.');
        const { data, error } = await sb.rpc('join_trip', { p_code: code });
        fail(error);
        await loadMine();
        setTripId((data as any).id);
      },
      deleteTrip: async (id) => {
        if (live) {
          const { error } = await sb.rpc('delete_trip', { p_trip: id });
          fail(error);
        }
        const rest = trips.filter((t) => t.id !== id);
        setTrips(rest);
        if (tripId === id) {
          setTripId(rest[0]?.id ?? null);
          if (!live || !rest.length) {
            setMembers([]);
            setOptions([]);
            setChat([]);
            setPolls([]);
            setUpdates([]);
            setExpenses([]);
            setPayments([]);
          }
        }
      },
      selectTrip: (id) => {
        if (!live && id !== 'demo-lisbon') return setTripId(id);
        if (!live) return startDemo(me?.name);
        setTripId(id);
      },

      // ── Plan ──
      addOption: async (kind, o) => {
        const t = needTrip();
        // Whoever adds an option votes for it, so it's ready to confirm straight away.
        if (live) {
          const { data, error } = await sb
            .from('plan_options')
            .insert({ trip_id: t.id, kind, title: o.title.trim(), price: o.price, details: o.details })
            .select('id')
            .single();
          fail(error);
          if (data?.id) fail((await sb.from('plan_votes').upsert({ trip_id: t.id, kind, user_id: myId, option_id: data.id })).error);
          await loadTrip(t.id);
        } else {
          setOptions((os) => [
            ...os.map((x) => (x.kind === kind ? { ...x, votes: x.votes.filter((v) => v !== myId) } : x)),
            { id: uid(), kind, title: o.title.trim(), price: o.price, details: o.details, createdBy: myId, votes: [myId] },
          ]);
        }
      },
      removeOption: async (id) => {
        if (live) fail((await sb.from('plan_options').delete().eq('id', id)).error);
        else setOptions((os) => os.filter((o) => o.id !== id));
      },
      vote: async (kind, optionId) => {
        const t = needTrip();
        // Show the vote straight away, then save it.
        setOptions((os) =>
          os.map((o) => (o.kind !== kind ? o : { ...o, votes: o.id === optionId ? [...o.votes.filter((v) => v !== myId), myId] : o.votes.filter((v) => v !== myId) })),
        );
        if (live) {
          const { error } = await sb.from('plan_votes').upsert({ trip_id: t.id, kind, user_id: myId, option_id: optionId });
          fail(error);
        }
      },
      confirmStep: async (index, optionId) => {
        const t = needTrip();
        if (live) {
          const { error } = await sb.rpc('confirm_step', { p_trip: t.id, p_step: index, p_option: optionId ?? null });
          fail(error);
          await loadTrip(t.id);
        } else {
          const opt = options.find((o) => o.id === optionId);
          const key = STEP_KINDS[index] as keyof Trip['chosen'] | undefined;
          setTrips((ts) =>
            ts.map((x) =>
              x.id !== t.id
                ? x
                : {
                    ...x,
                    step: Math.max(x.step, index + 1),
                    chosen: key ? { ...x.chosen, [key]: optionId ?? null } : x.chosen,
                    startDate: index === 0 ? opt?.details.start ?? x.startDate : x.startDate,
                    endDate: index === 0 ? opt?.details.end ?? x.endDate : x.endDate,
                  },
            ),
          );
          const label = index < 3 ? opt?.title ?? '' : 'the plan. Everything is set!';
          setChat((c) => [...c, { id: uid(), kind: 'system', from: null, text: `${me?.name} confirmed ${index < 3 ? STEP_NAMES[index].toLowerCase() + ': ' : ''}${label}`, at: nowIso(), reactions: {} }]);
        }
      },

      // ── Chat ──
      sendMessage: async (text) => {
        const t = needTrip();
        if (live) fail((await sb.from('messages').insert({ trip_id: t.id, body: text })).error);
        else setChat((c) => [...c, { id: uid(), kind: 'text', from: myId, text, at: nowIso(), reactions: {} }]);
      },
      react: async (messageId, emoji) => {
        const t = needTrip();
        const msg = chat.find((m) => m.id === messageId);
        const already = msg?.reactions[emoji]?.includes(myId);
        // Tapping the same emoji again takes it back.
        setChat((c) =>
          c.map((m) => {
            if (m.id !== messageId) return m;
            const r = { ...m.reactions };
            const list = (r[emoji] ?? []).filter((x) => x !== myId);
            r[emoji] = already ? list : [...list, myId];
            if (!r[emoji].length) delete r[emoji];
            return { ...m, reactions: r };
          }),
        );
        if (!live) return;
        if (already) fail((await sb.from('message_reactions').delete().match({ message_id: messageId, user_id: myId, emoji })).error);
        else fail((await sb.from('message_reactions').insert({ message_id: messageId, trip_id: t.id, emoji })).error);
      },
      createPoll: async (question, opts, closes) => {
        const t = needTrip();
        if (live) {
          const { data, error } = await sb.from('polls').insert({ trip_id: t.id, question, options: opts, closes }).select('id').single();
          fail(error);
          fail((await sb.from('messages').insert({ trip_id: t.id, kind: 'poll', poll_id: (data as any).id })).error);
        } else {
          const id = uid();
          setPolls((ps) => [...ps, { id, by: myId, question, closes, options: opts.map((name) => ({ name, voters: [] })) }]);
          setChat((c) => [...c, { id: uid(), kind: 'poll', from: myId, text: '', at: nowIso(), pollId: id, reactions: {} }]);
        }
      },
      votePoll: async (pollId, option) => {
        const t = needTrip();
        setPolls((ps) =>
          ps.map((p) =>
            p.id !== pollId ? p : { ...p, options: p.options.map((o, i) => ({ ...o, voters: i === option ? [...o.voters.filter((v) => v !== myId), myId] : o.voters.filter((v) => v !== myId) })) },
          ),
        );
        if (live) fail((await sb.from('poll_votes').upsert({ poll_id: pollId, trip_id: t.id, user_id: myId, option })).error);
      },

      // ── Money ──
      addExpense: async (what, amount) => {
        const t = needTrip();
        if (live) fail((await sb.from('expenses').insert({ trip_id: t.id, what, amount })).error);
        else setExpenses((e) => [...e, { id: uid(), what, amount, paidBy: myId, at: nowIso() }]);
      },
      removeExpense: async (id) => {
        if (live) fail((await sb.from('expenses').delete().eq('id', id)).error);
        else setExpenses((e) => e.filter((x) => x.id !== id));
      },
      recordPayment: async (from, to, amount, method) => {
        const t = needTrip();
        if (live) fail((await sb.from('payments').insert({ trip_id: t.id, from_user: from, to_user: to, amount, method })).error);
        else setPayments((p) => [...p, { id: uid(), from, to, amount, method, at: nowIso() }]);
      },

      markUpdatesRead: async () => {
        setUpdates((u) => (u.some((x) => x.unread) ? u.map((x) => ({ ...x, unread: false })) : u));
        if (live && trip) await sb.from('trip_members').update({ updates_seen_at: nowIso() }).match({ trip_id: trip.id, user_id: myId });
      },
    };
  }, [live, sb, ready, session, demoSignedIn, me, profileBlank, myId, trips, trip, tripId, members, options, chat, polls, updates, expenses, payments, loadMine, loadTrip, startDemo]);

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}

export function useTrip() {
  const ctx = useContext(TripContext);
  if (!ctx) throw new Error('useTrip must be used inside TripProvider');
  return ctx;
}
