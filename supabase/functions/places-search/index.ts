// Supabase server function: POST { destination, category }
// Asks Google Maps (through SerpApi, the same key as flight search) for the best-rated
// places of one kind in the trip's destination, and sends back a simple list.
// Needs the SERPAPI_KEY secret:  supabase secrets set SERPAPI_KEY=your-key
import { cors, json } from '../_shared/serpapi.ts';

const QUERIES: Record<string, string> = {
  todo: 'top things to do',
  food: 'best restaurants',
  stay: 'best hotels',
  cafe: 'best cafes',
  night: 'best bars',
};

// deno-lint-ignore no-explicit-any
type Raw = any;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405);

  const key = Deno.env.get('SERPAPI_KEY');
  if (!key) return json({ error: 'not_set_up' }, 503);

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const destination = String(body.destination ?? '').trim().slice(0, 80);
  const category = String(body.category ?? 'todo');
  if (!destination || !QUERIES[category]) return json({ error: 'Pick a destination and a kind of place.' }, 400);

  const params = new URLSearchParams({ engine: 'google_maps', type: 'search', hl: 'en', q: `${QUERIES[category]} in ${destination}`, api_key: key });
  const res = await fetch(`https://serpapi.com/search.json?${params}`);
  const raw: Raw = await res.json();
  if (!res.ok || raw.error) return json({ error: raw.error ?? 'Google Maps search failed' }, res.status === 429 ? 429 : 502);

  const places = (raw.local_results ?? []).slice(0, 20).map((p: Raw) => ({
    id: String(p.place_id ?? p.data_id ?? p.title),
    name: p.title ?? '',
    kind: p.type ?? '',
    rating: typeof p.rating === 'number' ? p.rating : null,
    reviews: typeof p.reviews === 'number' ? p.reviews : 0,
    price: p.price ?? '',
    address: p.address ?? '',
    lat: p.gps_coordinates?.latitude ?? null,
    lng: p.gps_coordinates?.longitude ?? null,
    website: p.website ?? '',
    reserveUrl: p.reserve_a_table?.link ?? p.reservations?.[0]?.link ?? '',
    photo: p.thumbnail ?? '',
    placeId: p.place_id ?? '',
  }));
  return json({ places });
});
