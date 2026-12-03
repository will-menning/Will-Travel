// Flight search for the group.
//
// Live mode: the app asks our Supabase server function "flight-search", which
// asks Google Flights (through SerpApi) and sends back cleaned-up results.
// The SerpApi key lives only on the server, never inside the app.
//
// Demo mode: when no Supabase project is set up yet, we make up realistic
// sample results so every screen still works.

export type FlightLeg = {
  airline: string;
  flightNumber: string;
  from: { code: string; name: string; time: string };
  to: { code: string; name: string; time: string };
  minutes: number;
};

export type FlightOption = {
  id: string;
  price: number;
  totalMinutes: number;
  stops: number;
  legs: FlightLeg[];
  layovers: { code: string; name: string; minutes: number }[];
  /** True for the handful Google marks as "best" (good mix of price and time). */
  best: boolean;
  often_delayed?: boolean;
};

export type PriceInsights = {
  lowest: number | null;
  /** Google's verdict: "low", "typical" or "high". */
  level: 'low' | 'typical' | 'high' | null;
  typicalRange: [number, number] | null;
  /** Price over recent weeks: [unix seconds, price]. */
  history: [number, number][];
};

export type FlightSearch = {
  from: string; // airport code, e.g. BOS
  to: string; // airport code, e.g. LIS
  depart: string; // YYYY-MM-DD
  return?: string; // YYYY-MM-DD, leave out for one way
  adults?: number;
};

export type FlightResults = {
  search: FlightSearch;
  options: FlightOption[];
  insights: PriceInsights;
  checkedAt: string; // ISO time
  demo: boolean;
};

/** Home airports for the cities members list in their profile. */
export const CITY_AIRPORTS: Record<string, string> = {
  Boston: 'BOS',
  London: 'LHR',
  Toronto: 'YYZ',
  Chicago: 'ORD',
  Dublin: 'DUB',
  'Mexico City': 'MEX',
  Sydney: 'SYD',
  Austin: 'AUS',
  'New York': 'JFK',
  'Los Angeles': 'LAX',
  'San Francisco': 'SFO',
  Paris: 'CDG',
  Madrid: 'MAD',
  Lisbon: 'LIS',
};

export const airportFor = (city?: string) => (city ? CITY_AIRPORTS[city] : undefined);

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const flightsLive = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/** Search flights. Uses the live service when set up, otherwise sample results. */
export async function searchFlights(search: FlightSearch): Promise<FlightResults> {
  if (!flightsLive) return demoResults(search);
  const res = await fetch(`${SUPABASE_URL}/functions/v1/flight-search`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      apikey: SUPABASE_ANON_KEY!,
    },
    body: JSON.stringify(search),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(friendlyError(res.status, text));
  }
  return (await res.json()) as FlightResults;
}

function friendlyError(status: number, text: string) {
  if (status === 429) return 'Too many searches this month. Try again later.';
  if (status === 400) return 'Check the airports and dates, then try again.';
  return `Could not reach flight search (${status}). ${text}`.trim();
}

// ---------- Helpers for screens ----------

export const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US');

export function hoursAndMinutes(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** "7:40 PM" from "2027-05-11 19:40". */
export function clock(time: string) {
  const [, hm] = time.split(' ');
  if (!hm) return time;
  const [hh, mm] = hm.split(':').map(Number);
  const suffix = hh >= 12 ? 'PM' : 'AM';
  return `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${suffix}`;
}

export function stopsLabel(o: FlightOption) {
  if (o.stops === 0) return 'Nonstop';
  const where = o.layovers.map((l) => l.code).join(', ');
  return `${o.stops} stop${o.stops > 1 ? 's' : ''}${where ? ` in ${where}` : ''}`;
}

/** Plain-language advice from Google's price verdict. */
export function priceAdvice(i: PriceInsights): string | null {
  const range = i.typicalRange ? `${money(i.typicalRange[0])} to ${money(i.typicalRange[1])}` : null;
  if (i.level === 'low') return `Prices are low right now${range ? ` (usually ${range})` : ''}. A good time to book.`;
  if (i.level === 'high') return `Prices are higher than usual${range ? ` (usually ${range})` : ''}. Watch the price and wait if you can.`;
  if (i.level === 'typical') return `Prices are about normal${range ? ` (usually ${range})` : ''}.`;
  return null;
}

/** The cheapest, the fastest and Google's top pick, without repeats. */
export function highlights(options: FlightOption[]) {
  if (!options.length) return [];
  const cheapest = [...options].sort((a, b) => a.price - b.price)[0];
  const fastest = [...options].sort((a, b) => a.totalMinutes - b.totalMinutes)[0];
  const best = options.find((o) => o.best) ?? cheapest;
  const tags = new Map<string, { option: FlightOption; tags: string[] }>();
  for (const [tag, o] of [['Best overall', best], ['Cheapest', cheapest], ['Fastest', fastest]] as const) {
    const entry = tags.get(o.id) ?? { option: o, tags: [] };
    entry.tags.push(tag);
    tags.set(o.id, entry);
  }
  return [...tags.values()];
}

// ---------- Demo results ----------

const DEMO_AIRLINES = ['Atlantic Air', 'Coastal Airways', 'Northstar', 'Bluewing', 'Meridian'];
const HUBS = [
  { code: 'EWR', name: 'Newark' },
  { code: 'MAD', name: 'Madrid' },
  { code: 'LHR', name: 'London Heathrow' },
  { code: 'FRA', name: 'Frankfurt' },
];

function seeded(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function addMinutes(date: string, startMinutes: number, add: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCMinutes(startMinutes + add);
  const iso = d.toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)}`;
}

export function demoResults(search: FlightSearch): FlightResults {
  const rand = seeded(`${search.from}-${search.to}-${search.depart}-${search.return ?? ''}`);
  const base = 450 + Math.round(rand() * 500);
  const options: FlightOption[] = Array.from({ length: 6 }, (_, i) => {
    const stops = i === 0 || i === 3 ? 0 : 1;
    const flyMinutes = 380 + Math.round(rand() * 240);
    const layover = stops ? 70 + Math.round(rand() * 160) : 0;
    const start = 6 * 60 + Math.round(rand() * 15 * 60);
    const airline = DEMO_AIRLINES[Math.floor(rand() * DEMO_AIRLINES.length)];
    const hub = HUBS[Math.floor(rand() * HUBS.length)];
    const num = () => `${airline.slice(0, 2).toUpperCase()} ${100 + Math.floor(rand() * 800)}`;
    const legs: FlightLeg[] = stops
      ? [
          {
            airline,
            flightNumber: num(),
            from: { code: search.from, name: search.from, time: addMinutes(search.depart, start, 0) },
            to: { code: hub.code, name: hub.name, time: addMinutes(search.depart, start, flyMinutes * 0.35) },
            minutes: Math.round(flyMinutes * 0.35),
          },
          {
            airline,
            flightNumber: num(),
            from: { code: hub.code, name: hub.name, time: addMinutes(search.depart, start, flyMinutes * 0.35 + layover) },
            to: { code: search.to, name: search.to, time: addMinutes(search.depart, start, flyMinutes + layover) },
            minutes: Math.round(flyMinutes * 0.65),
          },
        ]
      : [
          {
            airline,
            flightNumber: num(),
            from: { code: search.from, name: search.from, time: addMinutes(search.depart, start, 0) },
            to: { code: search.to, name: search.to, time: addMinutes(search.depart, start, flyMinutes) },
            minutes: flyMinutes,
          },
        ];
    return {
      id: `demo-${i}`,
      price: Math.round(base * (stops ? 0.78 : 1) + rand() * 180),
      totalMinutes: flyMinutes + layover,
      stops,
      legs,
      layovers: stops ? [{ ...hub, minutes: layover }] : [],
      best: i < 2,
      often_delayed: rand() > 0.85,
    };
  });
  const lowest = Math.min(...options.map((o) => o.price));
  const typicalRange: [number, number] = [Math.round(base * 0.8), Math.round(base * 1.15)];
  const now = Math.floor(Date.now() / 1000);
  const history: [number, number][] = Array.from({ length: 30 }, (_, d) => [
    now - (29 - d) * 86400,
    Math.round(base * (0.85 + rand() * 0.35)),
  ]);
  return {
    search,
    options,
    insights: {
      lowest,
      level: lowest < typicalRange[0] ? 'low' : lowest > typicalRange[1] ? 'high' : 'typical',
      typicalRange,
      history,
    },
    checkedAt: new Date().toISOString(),
    demo: true,
  };
}
