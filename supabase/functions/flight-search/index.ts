// Supabase server function: POST { from, to, depart, return?, adults? }
// Returns cleaned-up Google Flights results. Needs the SERPAPI_KEY secret:
//   supabase secrets set SERPAPI_KEY=your-key
import { cors, json, searchGoogleFlights, validate } from '../_shared/serpapi.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405);

  const key = Deno.env.get('SERPAPI_KEY');
  if (!key) return json({ error: 'Flight search is not set up yet (missing SERPAPI_KEY).' }, 500);

  let search;
  try {
    search = validate(await req.json());
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }

  try {
    return json(await searchGoogleFlights(search, key));
  } catch (e) {
    // deno-lint-ignore no-explicit-any
    return json({ error: (e as Error).message }, (e as any).status ?? 502);
  }
});
