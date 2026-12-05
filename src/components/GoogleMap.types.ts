// What the Google map component needs. The phone version (GoogleMap.tsx) and
// the web version (GoogleMap.web.tsx) both take exactly these props.
import type { LatLng } from '@/data/mapData';

export type MapPin = {
  id: string;
  position: LatLng;
  /** One or two letters shown inside the pin. */
  label: string;
  color: string;
  title: string;
  /** Round pins for people, square-ish tags for places and stamps. */
  shape: 'round' | 'tag';
};

export type MapLine = { id: string; path: LatLng[]; color: string };

export type MapFocus = { center: LatLng; zoom: number; key: number };

export type GoogleMapProps = {
  pins: MapPin[];
  lines: MapLine[];
  focus: MapFocus;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Tap (in drop mode) or long-press on the map to drop a pin. */
  dropMode: boolean;
  onDropPin: (at: LatLng) => void;
  height: number;
};

/** The Google Maps key for the web. Phone builds get theirs from app.config.js. */
export const GOOGLE_MAPS_WEB_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '';
