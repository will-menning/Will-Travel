// Supabase server function, run once a day by a schedule (see supabase/flights.sql).
// For every watched route it checks today's lowest price, saves it to the
// price history, and posts in the trip's Updates when the price drops. Needs SERPAPI_KEY. SUPABASE_URL and
// SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { json, searchGoogleFlights } from '../_shared/serpapi.ts';

Deno.serve(async () => {
  const key = Deno.env.get('SERPAPI_KEY');
  if (!key) return json({ error: 'missing SERPAPI_KEY' }, 500);
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  const today = new Date().toISOString().slice(0, 10);
  const { data: watches, error } = await db
    .from('flight_watches')
    .select('*')
    .eq('active', true)
    .gte('depart_date', today);
  if (error) return json({ error: error.message }, 500);

  const results = [];
  for (const w of watches ?? []) {
    try {
      const r = await searchGoogleFlights(
        { from: w.from_airport, to: w.to_airport, depart: w.depart_date, return: w.return_date ?? undefined, adults: 1 },
        key,
      );
      const price = r.insights.lowest;
      if (price == null) continue;
      await db.from('flight_price_points').insert({ watch_id: w.id, price, price_level: r.insights.level });
      const dropped = w.last_price != null && price < w.last_price;
      const hitTarget = w.target_price != null && price <= w.target_price;
      await db
        .from('flight_watches')
        .update({
          last_price: price,
          lowest_seen: w.lowest_seen == null ? price : Math.min(w.lowest_seen, price),
          last_checked_at: new Date().toISOString(),
          last_change: dropped || hitTarget ? price - (w.last_price ?? price) : 0,
          alert_pending: dropped || hitTarget,
        })
        .eq('id', w.id);
      if (dropped || hitTarget) {
        const was = w.last_price != null ? ` (was $${Math.round(w.last_price)})` : '';
        await db.from('updates').insert({
          trip_id: w.trip_id,
          icon: 'airplane',
          body: `Flight price drop: ${w.from_airport} to ${w.to_airport} is now $${Math.round(price)}${was}.`,
        });
      }
      results.push({ id: w.id, price, dropped, hitTarget });
    } catch (e) {
      results.push({ id: w.id, error: (e as Error).message });
    }
  }
  return json({ checked: results.length, results });
});
