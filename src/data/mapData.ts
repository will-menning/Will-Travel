// Real map positions (latitude/longitude) for the sample trip, used by the
// Google map on the Map tab. Later these come from the backend: places from
// reviews, team spots from location sharing, stamps from check-ins.

export type LatLng = { lat: number; lng: number };

export const LISBON: LatLng = { lat: 38.7139, lng: -9.1394 };

/** Places in Lisbon, by the same letter ids as PLACES in sample.ts. */
export const PLACE_SPOTS: Record<string, LatLng> = {
  A: { lat: 38.7072, lng: -9.1428 }, // Casa do Rio Guesthouse (sample), Cais do Sodré
  B: { lat: 38.7139, lng: -9.1335 }, // São Jorge Castle
  C: { lat: 38.7127, lng: -9.1462 }, // Taberna da Esquina (sample), Bairro Alto
  D: { lat: 38.6916, lng: -9.216 }, // Belém Tower
  E: { lat: 38.7192, lng: -9.1326 }, // Senhora do Monte viewpoint
  F: { lat: 38.7108, lng: -9.1385 }, // Central Pharmacy (sample), Baixa
};

/** Where each teammate is right now (sample). Ana has location sharing off. */
export const TEAM_LIVE: Record<string, LatLng> = {
  jesse: { lat: 38.7078, lng: -9.1415 },
  maya: { lat: 38.7145, lng: -9.1345 },
  sam: { lat: 38.7131, lng: -9.1472 },
  priya: { lat: 38.7066, lng: -9.1437 },
  liam: { lat: 38.6925, lng: -9.2138 },
  rosa: { lat: 38.7186, lng: -9.1318 },
  kenji: { lat: 38.7101, lng: -9.1377 },
};

/** Home cities, used to draw each person's flight path to the trip. */
export const HOME_CITIES: Record<string, LatLng> = {
  Boston: { lat: 42.3601, lng: -71.0589 },
  London: { lat: 51.5074, lng: -0.1278 },
  Toronto: { lat: 43.6532, lng: -79.3832 },
  Chicago: { lat: 41.8781, lng: -87.6298 },
  Dublin: { lat: 53.3498, lng: -6.2603 },
  'Mexico City': { lat: 19.4326, lng: -99.1332 },
  Sydney: { lat: -33.8688, lng: 151.2093 },
  Austin: { lat: 30.2672, lng: -97.7431 },
};

/** Your travel stamps, by city name (matches STAMPS in sample.ts). */
export const STAMP_SPOTS: Record<string, LatLng> = {
  Tokyo: { lat: 35.6762, lng: 139.6503 },
  Paris: { lat: 48.8566, lng: 2.3522 },
  Rome: { lat: 41.9028, lng: 12.4964 },
  'Reykjavík': { lat: 64.1466, lng: -21.9426 },
  'Mexico City': { lat: 19.4326, lng: -99.1332 },
  Sydney: { lat: -33.8688, lng: 151.2093 },
};

/** A few badges each teammate has earned, shown when you tap their pin. */
export const TEAM_BADGES: Record<string, string[]> = {
  jesse: ['Ambassador', 'First Flight', 'Three Continents', 'Island Hopper'],
  maya: ['Three Continents', 'Trusted Reviewer'],
  sam: ['First Flight', 'Good Guide'],
  priya: ['Team Captain', 'Square Deal', 'First Flight'],
  liam: ['Island Hopper'],
  rosa: ['Seven Hills', 'Three Continents'],
  kenji: ['First Flight', 'Three Continents', 'Island Hopper'],
  ana: ['First Flight'],
};

/** Distance in km along the earth's surface. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
