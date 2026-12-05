// Links that open Google Calendar with an event already filled in.
// No Google account setup needed in WayWil: the person just taps Save in Google Calendar.

const compact = (iso: string) => iso.replace(/-/g, '');

function nextDay(iso: string) {
  const d = new Date(iso + 'T12:00');
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}

function link(params: Record<string, string>) {
  const q = Object.entries(params)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('&');
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&${q}`;
}

/** The whole trip as an all-day event from the first to the last day. */
export function tripLink(destination: string, start: string, end: string) {
  return link({
    text: `Trip to ${destination}`,
    dates: `${compact(start)}/${nextDay(end)}`,
    location: destination,
    details: 'Planned with WayWil',
  });
}

/** One plan on one day. "7:40 PM" becomes a one-hour event; anything else becomes all-day. */
export function eventLink(e: { date: string; time: string; title: string; where?: string }) {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(e.time.trim());
  let dates = `${compact(e.date)}/${nextDay(e.date)}`;
  if (m) {
    let h = Number(m[1]) % 12;
    if (m[3].toUpperCase() === 'PM') h += 12;
    const startT = `${String(h).padStart(2, '0')}${m[2]}00`;
    const endH = h + 1;
    const endDate = endH >= 24 ? nextDay(e.date) : compact(e.date);
    dates = `${compact(e.date)}T${startT}/${endDate}T${String(endH % 24).padStart(2, '0')}${m[2]}00`;
  }
  return link({ text: e.title, dates, location: e.where ?? '', details: 'Planned with WayWil' });
}
