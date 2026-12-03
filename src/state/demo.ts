// Demo mode: the sample Lisbon trip, in the same shapes the backend uses.
// The app uses this when no backend is connected (no .env file yet).
import { CHAT, DATES, EXPENSES, FLIGHTS, LODGING, MEMBERS, POLLS, TRIP, UPDATES } from '@/data/sample';
import type { ChatMessage, Expense, Person, PlanOption, Poll, Trip, Update } from './types';

export const DEMO_ME = 'jesse';

const HANDLES: Record<string, Partial<Person>> = {
  sam: { venmo: 'sam-example', paypal: 'samexample' },
  priya: { venmo: 'priya-example', cashtag: 'priyaexample' },
  maya: { paypal: 'mayaexample' },
};

export const demoMembers = (): Person[] =>
  MEMBERS.map((m) => ({
    id: m.id,
    name: m.name,
    country: m.country,
    city: m.city ?? '',
    color: m.color,
    role: m.id === 'jesse' ? 'organizer' : m.id === 'priya' ? 'co-organizer' : 'member',
    ...HANDLES[m.id],
  }));

export const demoTrip = (): Trip => ({
  id: 'demo-lisbon',
  destination: TRIP.destination,
  kind: 'City',
  currency: 'USD',
  inviteCode: 'LISBON',
  step: 1,
  chosen: { dates: 'may11', flight: null, lodging: null },
  startDate: TRIP.startDate,
  endDate: TRIP.endDate,
});

// Spread sample "yes" counts across members so the vote numbers look real.
const voters = (n: number) => MEMBERS.slice(1, 1 + n).map((m) => m.id);

export const demoOptions = (): PlanOption[] => [
  ...DATES.map((d) => ({
    id: d.id,
    kind: 'dates' as const,
    title: d.label,
    price: null,
    details: d.id === 'may11' ? { start: '2027-05-11', end: '2027-05-18' } : d.id === 'may4' ? { start: '2027-05-04', end: '2027-05-11' } : { start: '2027-05-25', end: '2027-06-01' },
    createdBy: 'jesse',
    votes: d.id === 'may11' ? ['jesse', ...voters(7)] : voters(d.yes),
  })),
  ...FLIGHTS.map((f) => ({
    id: f.id,
    kind: 'flight' as const,
    title: f.airline,
    price: f.price,
    details: { note: [f.route, `${f.when} · ${f.length}`, ...f.notes].join('\n'), warn: f.warn },
    createdBy: 'priya',
    votes: voters(f.votes),
  })),
  ...LODGING.map((l) => ({
    id: l.id,
    kind: 'lodging' as const,
    title: l.name,
    price: l.night,
    details: { note: [`★ ${l.rating} · ${l.reviews} reviews`, ...l.notes].join('\n'), rooms: l.rooms, warn: l.warn },
    createdBy: 'maya',
    votes: [],
  })),
];

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

export const demoChat = (): ChatMessage[] =>
  CHAT.map((m, i) => {
    const at = minutesAgo((CHAT.length - i) * 17);
    if (m.kind === 'system') return { id: `m${i}`, kind: 'system', from: null, text: m.text, at, reactions: {} };
    if (m.kind === 'poll') return { id: `m${i}`, kind: 'poll', from: 'priya', text: '', at, pollId: m.pollId, reactions: {} };
    const reactions: Record<string, string[]> = {};
    for (const [e, n] of Object.entries(m.reactions ?? {})) reactions[e] = voters(n);
    return { id: `m${i}`, kind: 'text', from: m.from, text: m.text, at, reactions };
  });

export const demoPolls = (): Poll[] => POLLS.map((p) => ({ ...p, options: p.options.map((o) => ({ ...o, voters: [...o.voters] })) }));

export const demoUpdates = (): Update[] =>
  UPDATES.map((u, i) => ({ id: String(u.id), icon: u.icon, text: u.text, at: minutesAgo(i * 600 + 20), unread: u.unread }));

export const demoExpenses = (): Expense[] =>
  EXPENSES.map((e, i) => ({ id: `e${i}`, what: e.what, amount: e.amount, paidBy: e.paidBy, at: minutesAgo(1000 - i) }));
