// Turn "2027-05-11" and "2027-05-18" into "May 11 – 18, 2027".
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'June', 'July', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
const parts = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m: MONTHS[m - 1], d };
};

export function datesLabel(start: string, end?: string | null) {
  const a = parts(start);
  if (!end) return `${a.m} ${a.d}, ${a.y}`;
  const b = parts(end);
  if (a.y !== b.y) return `${a.m} ${a.d}, ${a.y} – ${b.m} ${b.d}, ${b.y}`;
  if (a.m !== b.m) return `${a.m} ${a.d} – ${b.m} ${b.d}, ${b.y}`;
  return `${a.m} ${a.d} – ${b.d}, ${b.y}`;
}

export function nightsBetween(start?: string | null, end?: string | null) {
  if (!start || !end) return null;
  const n = Math.round((new Date(end + 'T12:00').getTime() - new Date(start + 'T12:00').getTime()) / 86_400_000);
  return n > 0 ? n : null;
}

export const isIsoDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(s + 'T12:00').getTime());

export const timeLabel = (iso: string) => {
  const d = new Date(iso);
  const today = new Date().toDateString() === d.toDateString();
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return today ? time : `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${time}`;
};
