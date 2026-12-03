// The shapes of the app's data. The same shapes are used in demo mode
// (sample data) and live mode (the Supabase backend).

export type Role = 'organizer' | 'co-organizer' | 'member';

export type Person = {
  id: string;
  name: string;
  country: string;
  city: string;
  color: string;
  role?: Role;
  venmo?: string;
  paypal?: string;
  cashtag?: string;
};

export type Trip = {
  id: string;
  destination: string;
  kind: string;
  currency: string;
  inviteCode: string;
  step: number; // 0 dates, 1 flights, 2 lodging, 3 costs, 4 finished
  chosen: { dates: string | null; flight: string | null; lodging: string | null };
  startDate: string | null;
  endDate: string | null;
};

export type OptionKind = 'dates' | 'flight' | 'lodging';

export type PlanOption = {
  id: string;
  kind: OptionKind;
  title: string;
  price: number | null;
  details: { note?: string; start?: string; end?: string; rooms?: number; warn?: string };
  createdBy: string;
  votes: string[]; // ids of people who picked it
};

export type ChatMessage = {
  id: string;
  kind: 'text' | 'system' | 'poll';
  from: string | null;
  text: string;
  at: string; // ISO time
  pollId?: string | null;
  reactions: Record<string, string[]>; // emoji -> people who reacted
};

export type Poll = {
  id: string;
  by: string;
  question: string;
  closes: string;
  options: { name: string; voters: string[] }[];
};

export type Update = { id: string; icon: string; text: string; at: string; unread: boolean };

export type Expense = { id: string; what: string; amount: number; paidBy: string; at: string };

export type Payment = { id: string; from: string; to: string; amount: number; method: string; at: string };
