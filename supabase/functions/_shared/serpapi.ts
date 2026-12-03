// Talks to Google Flights through SerpApi and turns the answer into the
// simple shape the app uses (see src/lib/flights.ts). Runs on Supabase only.

export type Search = { from: string; to: string; depart: string; return?: string; adults?: number };

const CODE = /^[A-Z]{3}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function validate(body: unknown): Search {
  const b = (body ?? {}) as Record<string, unknown>;
  const from = String(b.from ?? '').toUpperCase().trim();
  const to = String(b.to ?? '').toUpperCase().trim();
  const depart = String(b.depart ?? '');
  const ret = b.return ? String(b.return) : undefined;
  const adults = Math.min(9, Math.max(1, Number(b.adults ?? 1) || 1));
  if (!CODE.test(from) || !CODE.test(to)) throw new Error('Airports must be 3-letter codes like BOS.');
  if (!DATE.test(depart) || (ret && !DATE.test(ret))) throw new Error('Dates must look like 2027-05-11.');
  return { from, to, depart, return: ret, adults };
}

// deno-lint-ignore no-explicit-any
type Raw = any;

function option(o: Raw, i: number, best: boolean) {
  const legs = (o.flights ?? []).map((f: Raw) => ({
    airline: f.airline ?? '',
    flightNumber: f.flight_number ?? '',
    from: { code: f.departure_airport?.id ?? '', name: f.departure_airport?.name ?? '', time: f.departure_airport?.time ?? '' },
    to: { code: f.arrival_airport?.id ?? '', name: f.arrival_airport?.name ?? '', time: f.arrival_airport?.time ?? '' },
    minutes: f.duration ?? 0,
  }));
  return {
    id: `${best ? 'b' : 'o'}${i}-${legs.map((l: Raw) => l.flightNumber).join('-')}`,
    price: o.price ?? 0,
    totalMinutes: o.total_duration ?? 0,
    stops: Math.max(0, legs.length - 1),
    legs,
    layovers: (o.layovers ?? []).map((l: Raw) => ({ code: l.id ?? '', name: l.name ?? '', minutes: l.duration ?? 0 })),
    best,
    often_delayed: (o.flights ?? []).some((f: Raw) => f.often_delayed_by_over_30_min),
  };
}

export async function searchGoogleFlights(search: Search, apiKey: string) {
  const params = new URLSearchParams({
    engine: 'google_flights',
    departure_id: search.from,
    arrival_id: search.to,
    outbound_date: search.depart,
    type: search.return ? '1' : '2',
    adults: String(search.adults ?? 1),
    currency: 'USD',
    hl: 'en',
    api_key: apiKey,
  });
  if (search.return) params.set('return_date', search.return);
  const res = await fetch(`https://serpapi.com/search.json?${params}`);
  const raw: Raw = await res.json();
  if (!res.ok || raw.error) {
    const err = new Error(raw.error ?? `SerpApi ${res.status}`);
    (err as Raw).status = res.status === 429 ? 429 : 502;
    throw err;
  }
  const options = [
    ...(raw.best_flights ?? []).map((o: Raw, i: number) => option(o, i, true)),
    ...(raw.other_flights ?? []).map((o: Raw, i: number) => option(o, i, false)),
  ].filter((o) => o.price > 0);
  const pi = raw.price_insights ?? {};
  const level = ['low', 'typical', 'high'].includes(pi.price_level) ? pi.price_level : null;
  return {
    search,
    options,
    insights: {
      lowest: pi.lowest_price ?? (options.length ? Math.min(...options.map((o) => o.price)) : null),
      level,
      typicalRange: Array.isArray(pi.typical_price_range) ? pi.typical_price_range : null,
      history: Array.isArray(pi.price_history) ? pi.price_history : [],
    },
    checkedAt: new Date().toISOString(),
    demo: false,
  };
}

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
