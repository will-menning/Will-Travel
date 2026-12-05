// Recommended places for a trip: things to do, food, places to stay.
//
// Live: the Supabase server function "places-search" asks Google Maps (through SerpApi,
// the same key as flight search) and sends back top-rated places with ratings and links.
// Until that key is added, or in the sample trip, the app shows sample places instead.
import { supabase } from './supabase';

export type PlaceCategory = 'todo' | 'food' | 'stay' | 'cafe' | 'night';

export const CATEGORIES: { id: PlaceCategory; label: string; icon: string; book: string }[] = [
  { id: 'todo', label: 'Things to do', icon: 'camera-outline', book: 'Get tickets' },
  { id: 'food', label: 'Restaurants', icon: 'restaurant-outline', book: 'Reserve a table' },
  { id: 'stay', label: 'Places to stay', icon: 'bed-outline', book: 'See prices and book' },
  { id: 'cafe', label: 'Cafes', icon: 'cafe-outline', book: 'See details' },
  { id: 'night', label: 'Nightlife', icon: 'wine-outline', book: 'See details' },
];

export type Place = {
  id: string;
  name: string;
  kind: string;
  rating: number | null;
  reviews: number;
  price: string; // "$$", "$120", or ""
  address: string;
  lat: number | null;
  lng: number | null;
  website: string;
  reserveUrl: string;
  photo: string;
  placeId: string;
};

export type PlaceResults = { places: Place[]; sample: boolean };

const cache = new Map<string, PlaceResults>();

export async function findPlaces(destination: string, category: PlaceCategory, demo: boolean): Promise<PlaceResults> {
  const key = `${destination}|${category}|${demo}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let out: PlaceResults | null = null;
  if (!demo && supabase) {
    const { data, error } = await supabase.functions.invoke<{ places: Place[] }>('places-search', { body: { destination, category } });
    if (!error && data) out = { places: data.places, sample: false };
    else {
      const status = (error as { context?: Response } | null)?.context?.status ?? 0;
      if (status === 429) throw new Error('Too many searches this month. Try again later.');
      // Not set up yet (or unreachable): fall back to sample places.
    }
  }
  out ??= { places: samplePlaces(destination, category), sample: true };
  cache.set(key, out);
  return out;
}

/** A score that favors high ratings backed by many reviews. */
export const score = (p: Place) => (p.rating ?? 0) * Math.log10(10 + p.reviews);

const enc = encodeURIComponent;

/** Where the main button goes: a booking page that fits the kind of place. */
export function bookingLink(p: Place, category: PlaceCategory, destination: string, dates?: { start: string | null; end: string | null }) {
  if (category === 'stay') {
    const when = dates?.start && dates.end ? `&checkin=${dates.start}&checkout=${dates.end}` : '';
    return `https://www.google.com/travel/search?q=${enc(`${p.name} ${destination}`)}${when}`;
  }
  if (p.reserveUrl) return p.reserveUrl;
  return mapsLink(p, destination);
}

/** The place on Google Maps, where reviews, photos, hours, tickets and Reserve buttons live. */
export function mapsLink(p: Place, destination: string) {
  const q = enc(`${p.name}, ${p.address || destination}`);
  return p.placeId
    ? `https://www.google.com/maps/search/?api=1&query=${q}&query_place_id=${enc(p.placeId)}`
    : `https://www.google.com/maps/search/?api=1&query=${q}`;
}

// ---------- Sample places (until the key is added, and in the sample trip) ----------

const SAMPLES: Record<PlaceCategory, [string, string, number, number, string][]> = {
  todo: [
    ['Old Town walking tour', 'Tour', 4.9, 2140, '$25'],
    ['Castle and city walls', 'Historic site', 4.6, 38120, '$15'],
    ['Riverside sunset viewpoint', 'Viewpoint', 4.8, 9650, ''],
    ['City history museum', 'Museum', 4.5, 7210, '$12'],
    ['Food market hall', 'Market', 4.6, 21400, ''],
    ['Day trip to the coast', 'Tour', 4.7, 1290, '$60'],
  ],
  food: [
    ['Family tavern by the square', 'Restaurant', 4.7, 3120, '$$'],
    ['Seafood grill on the river', 'Seafood restaurant', 4.6, 5480, '$$$'],
    ['Rooftop pizza and pasta', 'Italian restaurant', 4.4, 2210, '$$'],
    ['Plant-based kitchen', 'Vegetarian restaurant', 4.8, 960, '$$'],
    ['Late-night tapas bar', 'Tapas restaurant', 4.5, 1740, '$$'],
  ],
  stay: [
    ['Riverside guesthouse', 'Guest house', 4.7, 1180, '$140'],
    ['Old Town boutique hotel', 'Hotel', 4.8, 2460, '$210'],
    ['Big group apartment, 4 bedrooms', 'Apartment', 4.6, 310, '$320'],
    ['Budget hostel near the station', 'Hostel', 4.4, 3890, '$45'],
  ],
  cafe: [
    ['Corner bakery and coffee', 'Bakery', 4.7, 4120, '$'],
    ['Garden courtyard cafe', 'Cafe', 4.6, 1530, '$'],
    ['Specialty coffee roaster', 'Coffee shop', 4.8, 870, '$'],
  ],
  night: [
    ['Live music bar', 'Bar', 4.6, 2050, '$$'],
    ['Rooftop terrace bar', 'Cocktail bar', 4.5, 3310, '$$$'],
    ['Wine bar in the old quarter', 'Wine bar', 4.7, 1240, '$$'],
  ],
};

function samplePlaces(destination: string, category: PlaceCategory): Place[] {
  const city = destination.split(',')[0].trim();
  return SAMPLES[category].map(([name, kind, rating, reviews, price], i) => ({
    id: `sample-${category}-${i}`,
    name,
    kind,
    rating,
    reviews,
    price,
    address: city,
    lat: null,
    lng: null,
    website: '',
    reserveUrl: '',
    photo: '',
    placeId: '',
  }));
}
