// One place that holds the app's data while it runs.
// Right now it starts from the sample data. Later, these functions will
// save to and load from the backend instead.
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  CHAT,
  EXPENSES,
  ME_ID,
  POLLS,
  UPDATES,
  type ChatMessage,
  type Expense,
  type Poll,
  type Update,
} from '@/data/sample';

export type StepStatus = 'done' | 'current' | 'locked';
export const STEP_NAMES = ['Dates', 'Flights', 'Lodging', 'Costs'] as const;

type Picks = { dates: string | null; flight: string | null; lodging: string | null };

type TripState = {
  signedIn: boolean;
  myName: string;
  picks: Picks;
  steps: StepStatus[];
  chat: ChatMessage[];
  polls: Poll[];
  updates: Update[];
  expenses: Expense[];
  signIn: (name?: string) => void;
  signOut: () => void;
  pick: (key: keyof Picks, id: string) => void;
  confirmStep: (index: number) => void;
  sendMessage: (text: string) => void;
  react: (index: number, emoji: string) => void;
  vote: (pollId: string, option: number) => void;
  addExpense: (what: string, amount: number) => void;
  markUpdatesRead: () => void;
};

const TripContext = createContext<TripState | null>(null);

const nowTime = () =>
  new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

export function TripProvider({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState(false);
  const [myName, setMyName] = useState('Jesse');
  const [picks, setPicks] = useState<Picks>({ dates: 'may11', flight: null, lodging: null });
  const [steps, setSteps] = useState<StepStatus[]>(['done', 'current', 'locked', 'locked']);
  const [chat, setChat] = useState<ChatMessage[]>(CHAT);
  const [polls, setPolls] = useState<Poll[]>(POLLS);
  const [updates, setUpdates] = useState<Update[]>(UPDATES);
  const [expenses, setExpenses] = useState<Expense[]>(EXPENSES);

  const value = useMemo<TripState>(
    () => ({
      signedIn,
      myName,
      picks,
      steps,
      chat,
      polls,
      updates,
      expenses,
      signIn: (name) => {
        if (name?.trim()) setMyName(name.trim());
        setSignedIn(true);
      },
      signOut: () => setSignedIn(false),
      pick: (key, id) => setPicks((p) => ({ ...p, [key]: id })),
      confirmStep: (index) =>
        setSteps((s) =>
          s.map((st, i) => (i === index ? 'done' : i === index + 1 && st === 'locked' ? 'current' : st)),
        ),
      sendMessage: (text) =>
        setChat((c) => [...c, { kind: 'text', from: ME_ID, text, time: nowTime() }]),
      react: (index, emoji) =>
        setChat((c) =>
          c.map((m, i) => {
            if (i !== index || m.kind !== 'text') return m;
            const r = { ...(m.reactions ?? {}) };
            r[emoji] = (r[emoji] ?? 0) + 1;
            return { ...m, reactions: r };
          }),
        ),
      vote: (pollId, option) =>
        setPolls((ps) =>
          ps.map((p) =>
            p.id !== pollId
              ? p
              : {
                  ...p,
                  options: p.options.map((o, i) => ({
                    ...o,
                    voters:
                      i === option
                        ? [...o.voters.filter((v) => v !== ME_ID), ME_ID]
                        : o.voters.filter((v) => v !== ME_ID),
                  })),
                },
          ),
        ),
      addExpense: (what, amount) =>
        setExpenses((e) => [...e, { what, amount, paidBy: ME_ID }]),
      markUpdatesRead: () => setUpdates((u) => u.map((x) => ({ ...x, unread: false }))),
    }),
    [signedIn, myName, picks, steps, chat, polls, updates, expenses],
  );

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}

export function useTrip() {
  const ctx = useContext(TripContext);
  if (!ctx) throw new Error('useTrip must be used inside TripProvider');
  return ctx;
}
