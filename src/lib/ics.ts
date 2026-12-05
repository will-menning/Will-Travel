// Read events from a calendar file (.ics), the format Google Calendar exports
// and uses for its private calendar address. Only what WayWil needs: day, time, title, place.

export type CalendarEvent = { date: string; time: string; title: string; where: string };

const pad = (n: number) => String(n).padStart(2, '0');

function unescape(v: string) {
  return v.replace(/\\n/gi, ' ').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\').trim();
}

function timeLabel(h: number, m: number) {
  const ampm = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${pad(m)} ${ampm}`;
}

/** DTSTART value to a local date and time. All-day events get no time. */
function readStart(params: string, value: string): { date: string; time: string } | null {
  const d = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(value.trim());
  if (!d) return null;
  const [, y, mo, da, hh, mi, , z] = d;
  if (!hh || /VALUE=DATE(?!-)/i.test(params)) return { date: `${y}-${mo}-${da}`, time: '' };
  if (z) {
    // A UTC time: show it in this device's time zone.
    const t = new Date(Date.UTC(+y, +mo - 1, +da, +hh, +mi));
    return { date: `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`, time: timeLabel(t.getHours(), t.getMinutes()) };
  }
  // A time in the event's own zone (or floating): keep it as written.
  return { date: `${y}-${mo}-${da}`, time: timeLabel(+hh, +mi) };
}

export function parseIcs(text: string): CalendarEvent[] {
  // Long lines are folded onto the next line with a leading space. Join them back.
  const lines = text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '').split('\n');
  const out: CalendarEvent[] = [];
  let cur: Partial<CalendarEvent> | null = null;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') cur = {};
    else if (line === 'END:VEVENT') {
      if (cur?.date && cur.title) out.push({ date: cur.date, time: cur.time ?? '', title: cur.title, where: cur.where ?? '' });
      cur = null;
    } else if (cur) {
      const i = line.indexOf(':');
      if (i < 0) continue;
      const [name, ...params] = line.slice(0, i).split(';');
      const value = line.slice(i + 1);
      const key = name.toUpperCase();
      if (key === 'DTSTART') {
        const s = readStart(params.join(';'), value);
        if (s) Object.assign(cur, s);
      } else if (key === 'SUMMARY') cur.title = unescape(value);
      else if (key === 'LOCATION') cur.where = unescape(value);
    }
  }
  return out;
}
