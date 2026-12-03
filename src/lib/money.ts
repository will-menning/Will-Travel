// Money helpers: formatting, who owes whom, and payment app links.
// Will Travel never holds money. It works out the amounts and opens the
// payment app people already use, with the amount filled in.
import type { Expense, Payment, Person } from '@/state/types';

const SYMBOLS: Record<string, string> = { USD: '$', EUR: '€', GBP: '£', CAD: 'CA$', AUD: 'A$', MXN: 'MX$', JPY: '¥' };

export const money = (n: number, currency = 'USD', cents = false) =>
  (SYMBOLS[currency] ?? currency + ' ') +
  (cents ? n.toFixed(2) : Math.round(n).toLocaleString('en-US'));

export type Transfer = { from: string; to: string; amount: number };

/**
 * Split every shared bill equally between everyone on the trip, take off
 * anything already paid back, and return the fewest payments that settle it.
 */
export function settleUp(memberIds: string[], expenses: Expense[], payments: Payment[]): {
  balances: Record<string, number>;
  transfers: Transfer[];
} {
  const bal: Record<string, number> = Object.fromEntries(memberIds.map((id) => [id, 0]));
  const n = memberIds.length || 1;
  for (const e of expenses) {
    const share = e.amount / n;
    for (const id of memberIds) bal[id] -= share;
    bal[e.paidBy] = (bal[e.paidBy] ?? 0) + e.amount;
  }
  for (const p of payments) {
    bal[p.from] = (bal[p.from] ?? 0) + p.amount;
    bal[p.to] = (bal[p.to] ?? 0) - p.amount;
  }

  // Work in cents so rounding never leaves someone owing 0.01.
  const cents = Object.entries(bal).map(([id, v]) => ({ id, v: Math.round(v * 100) }));
  const owe = cents.filter((x) => x.v < 0).sort((a, b) => a.v - b.v);
  const get = cents.filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const transfers: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < owe.length && j < get.length) {
    const amt = Math.min(-owe[i].v, get[j].v);
    if (amt > 0) transfers.push({ from: owe[i].id, to: get[j].id, amount: amt / 100 });
    owe[i].v += amt;
    get[j].v -= amt;
    if (owe[i].v === 0) i++;
    if (get[j].v === 0) j++;
  }
  return { balances: bal, transfers };
}

export type PayLink = { app: 'Venmo' | 'PayPal' | 'Cash App'; url: string };

/** Links that open each payment app with the amount ready to send. */
export function payLinks(to: Person, amount: number, currency: string, note: string): PayLink[] {
  const amt = amount.toFixed(2);
  const links: PayLink[] = [];
  const venmo = to.venmo?.replace(/^@/, '').trim();
  const paypal = to.paypal?.replace(/^(https?:\/\/)?(www\.)?paypal\.me\//i, '').trim();
  const cash = to.cashtag?.replace(/^\$/, '').trim();
  // Venmo and Cash App only send US dollars.
  if (venmo && currency === 'USD')
    links.push({ app: 'Venmo', url: `https://venmo.com/${encodeURIComponent(venmo)}?txn=pay&amount=${amt}&note=${encodeURIComponent(note)}` });
  if (paypal)
    links.push({ app: 'PayPal', url: `https://paypal.me/${encodeURIComponent(paypal)}/${amt}${currency}` });
  if (cash && currency === 'USD')
    links.push({ app: 'Cash App', url: `https://cash.app/$${encodeURIComponent(cash)}/${amt}` });
  return links;
}
