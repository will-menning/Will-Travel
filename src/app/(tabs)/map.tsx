// Map: one Google map of the world with the trip's places and reviews, where
// each teammate is (with their badges), everyone's flight path to the trip,
// your travel stamps, and pins you drop that can become trip stops.
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';
import { Text } from '@/components/Text';
import GoogleMap from '@/components/GoogleMap';
import { GOOGLE_MAPS_WEB_KEY, type MapFocus, type MapLine, type MapPin } from '@/components/GoogleMap.types';
import { Avatar, Body, Button, Card, Chip, Eyebrow, Field, H2, Ionicons, ListItem, Row, Screen, type IconName } from '@/components/ui';
import { HOME_CITIES, LISBON, PLACE_SPOTS, STAMP_SPOTS, TEAM_BADGES, TEAM_LIVE, distanceKm, type LatLng } from '@/data/mapData';
import { MEMBERS, PLACES, STAMPS, TEAM_SPOTS, member } from '@/data/sample';
import { addStop, removeStop, useStops } from '@/state/stops';
import { useColors } from '@/theme';

type Layer = 'places' | 'team' | 'flights' | 'stamps' | 'stops';
const LAYERS: { id: Layer; label: string; icon: IconName }[] = [
  { id: 'places', label: 'Places', icon: 'star' },
  { id: 'team', label: 'Team', icon: 'people' },
  { id: 'flights', label: 'Flights', icon: 'airplane' },
  { id: 'stamps', label: 'Stamps', icon: 'ribbon' },
  { id: 'stops', label: 'My stops', icon: 'flag' },
];

const VIEWS = {
  lisbon: { center: LISBON, zoom: 13 },
  world: { center: { lat: 30, lng: -30 }, zoom: 2 },
};

const km = (n: number) => `${Math.round(n).toLocaleString()} km`;
const fixed = (p: LatLng) => `${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}`;

export default function MapScreen() {
  const c = useColors();
  const stops = useStops();
  const [layers, setLayers] = useState<Record<Layer, boolean>>({ places: true, team: true, flights: true, stamps: true, stops: true });
  const [selectedId, setSelectedId] = useState<string | null>('place:B');
  const [focus, setFocus] = useState<MapFocus>({ ...VIEWS.lisbon, key: 0 });
  const [dropMode, setDropMode] = useState(false);
  const [dropped, setDropped] = useState<LatLng | null>(null);
  const [stopName, setStopName] = useState('');

  // On the web, the full map needs a Google Maps key; without one it shows a simple preview.
  const fullMap = Platform.OS !== 'web' || !!GOOGLE_MAPS_WEB_KEY;

  const flyTo = (center: LatLng, zoom: number) => setFocus((f) => ({ center, zoom, key: f.key + 1 }));

  // Everything that can be drawn on the map.
  const all = useMemo(() => {
    const pins: (MapPin & { layer: Layer | 'drop' })[] = [];
    const lines: MapLine[] = [];
    for (const p of PLACES) {
      const at = PLACE_SPOTS[p.id];
      if (at) pins.push({ id: `place:${p.id}`, layer: 'places', position: at, label: p.id, color: c.accent, title: p.name, shape: 'tag' });
    }
    for (const s of TEAM_SPOTS) {
      const at = TEAM_LIVE[s.id];
      const m = member(s.id);
      if (at && m && !s.off) pins.push({ id: `team:${s.id}`, layer: 'team', position: at, label: m.name[0], color: m.color, title: m.name, shape: 'round' });
    }
    for (const m of MEMBERS) {
      const home = m.city ? HOME_CITIES[m.city] : undefined;
      if (!home) continue;
      pins.push({ id: `home:${m.id}`, layer: 'flights', position: home, label: m.name[0], color: m.color, title: `${m.name}'s home, ${m.city}`, shape: 'round' });
      lines.push({ id: `flight:${m.id}`, path: [home, LISBON], color: m.color });
    }
    for (const s of STAMPS) {
      const at = STAMP_SPOTS[s.city];
      if (at) pins.push({ id: `stamp:${s.city}`, layer: 'stamps', position: at, label: '★', color: '#7A4F00', title: `Stamp: ${s.city}`, shape: 'tag' });
    }
    for (const s of stops) {
      pins.push({ id: `stop:${s.id}`, layer: 'stops', position: s.position, label: String(stops.indexOf(s) + 1), color: '#0F1C2A', title: s.name, shape: 'tag' });
    }
    return { pins, lines };
  }, [c.accent, stops]);

  const pins = all.pins.filter((p) => p.layer === 'drop' || layers[p.layer as Layer]);
  if (dropped) pins.push({ id: 'drop', layer: 'drop', position: dropped, label: '+', color: '#A8231C', title: 'Dropped pin', shape: 'round' });
  const lines = layers.flights ? all.lines : [];

  const select = (id: string, zoom?: number) => {
    setSelectedId(id);
    const pin = all.pins.find((p) => p.id === id) ?? (id === 'drop' && dropped ? { position: dropped } : null);
    if (pin && zoom) flyTo(pin.position, zoom);
  };

  const onDropPin = (at: LatLng) => {
    setDropped(at);
    setStopName('');
    setSelectedId('drop');
    setDropMode(false);
  };

  const selectedPin = selectedId === 'drop' && dropped ? { id: 'drop', position: dropped } : all.pins.find((p) => p.id === selectedId);

  return (
    <Screen>
      {/* Layer switches (only when the full map is on) */}
      {fullMap && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {LAYERS.map((l) => {
          const on = layers[l.id];
          return (
            <Pressable
              key={l.id}
              accessibilityRole="switch"
              accessibilityState={{ checked: on }}
              onPress={() => setLayers((s) => ({ ...s, [l.id]: !s[l.id] }))}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 12,
                paddingVertical: 7,
                borderRadius: 999,
                borderWidth: 1.5,
                borderColor: on ? c.accent : c.line,
                backgroundColor: on ? c.accentSoft : c.surface,
              }}
            >
              <Ionicons name={l.icon} size={16} color={on ? c.accent : c.muted} />
              <Text style={{ color: on ? c.ink : c.muted, fontWeight: '700', fontSize: 14 }}>{l.label}</Text>
            </Pressable>
          );
        })}
      </View>}

      {/* The map, with jump buttons on top */}
      <View>
        <GoogleMap
          pins={pins}
          lines={lines}
          focus={focus}
          selectedId={selectedId}
          onSelect={(id) => select(id)}
          dropMode={dropMode}
          onDropPin={onDropPin}
          height={420}
        />
        <View pointerEvents="box-none" style={{ position: 'absolute', top: 10, left: 10, flexDirection: 'row', gap: 8 }}>
          <MapButton label="Lisbon" icon="location" onPress={() => flyTo(VIEWS.lisbon.center, VIEWS.lisbon.zoom)} />
          <MapButton label="World" icon="globe" onPress={() => flyTo(VIEWS.world.center, VIEWS.world.zoom)} />
        </View>
        {dropMode && (
          <View pointerEvents="none" style={{ position: 'absolute', bottom: 12, alignSelf: 'center', backgroundColor: c.surface, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999 }}>
            <Text style={{ color: c.ink, fontWeight: '700' }}>Tap the map to drop a pin</Text>
          </View>
        )}
      </View>

      {fullMap ? (
        <Row>
          <View style={{ flex: 1 }}>
            <Button label={dropMode ? 'Cancel' : 'Drop a pin'} icon="pin" ghost={!dropMode} onPress={() => setDropMode((d) => !d)} />
          </View>
        </Row>
      ) : (
        <Body muted>This is a simple preview map for now. Pins and flight paths will show here soon. Tap anything in the lists below to see it on the map.</Body>
      )}

      {selectedId && selectedPin ? details(selectedId, selectedPin.position) : null}

      <Card>
        <H2>Your team</H2>
        {TEAM_SPOTS.map((s) => {
          const m = member(s.id);
          return (
            <ListItem
              key={s.id}
              title={s.id === 'jesse' ? 'You' : m?.name ?? s.id}
              subtitle={s.off ? 'Location sharing is off' : `Near ${s.near} · ${s.seen}`}
              onPress={s.off ? undefined : () => select(`team:${s.id}`, 16)}
              right={<Avatar id={s.id} size={34} />}
            />
          );
        })}
      </Card>

      <Card>
        <H2>Places</H2>
        {PLACES.map((p) => (
          <ListItem key={p.id} title={`${p.id}. ${p.name}`} subtitle={`${p.kind} · ★ ${p.rating}`} onPress={() => select(`place:${p.id}`, 16)} />
        ))}
        <Button label="Discover more places" icon="compass" ghost onPress={() => router.push('/places')} />
      </Card>

      <Card>
        <H2>Trip stops from the map</H2>
        {stops.length === 0 ? (
          <Body muted>Drop a pin anywhere (or press and hold on the map) to add it as a stop.</Body>
        ) : (
          stops.map((s, i) => (
            <ListItem
              key={s.id}
              icon="flag"
              title={`${i + 1}. ${s.name}`}
              subtitle={fixed(s.position)}
              onPress={() => select(`stop:${s.id}`, 16)}
            />
          ))
        )}
      </Card>

      <Card>
        <H2>Your stamps</H2>
        {STAMPS.map((s) => (
          <ListItem key={s.city} icon="ribbon" title={`${s.city}, ${s.country}`} subtitle={s.when} onPress={() => select(`stamp:${s.city}`, 5)} />
        ))}
      </Card>
    </Screen>
  );

  // The card under the map for whatever is selected.
  // (Called as a function, not a component, so the name box keeps focus while typing.)
  function details(id: string, position: LatLng) {
    const [kind, key] = id.split(':') as [string, string];
    const actions = (
      <Row style={{ flexWrap: 'wrap' }}>
        <Button
          label="Directions"
          icon="navigate"
          ghost
          onPress={() => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${position.lat},${position.lng}`)}
        />
        <Button
          label="Open in Google Maps"
          icon="open"
          ghost
          onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${position.lat},${position.lng}`)}
        />
      </Row>
    );

    if (kind === 'place') {
      const p = PLACES.find((x) => x.id === key);
      if (!p) return null;
      return (
        <Card>
          <Eyebrow>{p.kind}</Eyebrow>
          <H2>{p.name}</H2>
          <Text style={{ color: c.gold, fontSize: 16 }}>★ {p.rating}</Text>
          <Body muted>Getting in: {p.access}</Body>
          <Body>“{p.review[1]}” — {p.review[0]}</Body>
          {actions}
        </Card>
      );
    }

    if (kind === 'team' || kind === 'home') {
      const m = member(key);
      if (!m) return null;
      const spot = TEAM_SPOTS.find((s) => s.id === key);
      const home = m.city ? HOME_CITIES[m.city] : undefined;
      return (
        <Card>
          <Row>
            <Avatar id={m.id} size={44} />
            <View style={{ flex: 1 }}>
              <Eyebrow>{kind === 'team' ? 'Teammate' : 'Flying in from'}</Eyebrow>
              <H2>{m.id === 'jesse' ? 'You' : m.name}</H2>
            </View>
          </Row>
          {kind === 'team' && spot ? <Body muted>Near {spot.near} · {spot.seen}</Body> : null}
          {home ? (
            <Body>
              Home: {m.city}, {m.country} · {km(distanceKm(home, LISBON))} to Lisbon
            </Body>
          ) : null}
          <Eyebrow>Badges</Eyebrow>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {(TEAM_BADGES[m.id] ?? []).map((b) => (
              <Chip key={b} label={b} tone="gold" />
            ))}
          </View>
          {kind === 'team' ? actions : null}
        </Card>
      );
    }

    if (kind === 'stamp') {
      const s = STAMPS.find((x) => x.city === key);
      if (!s) return null;
      const home = HOME_CITIES.Boston;
      return (
        <Card>
          <Eyebrow>Travel stamp</Eyebrow>
          <H2>
            {s.city}, {s.country}
          </H2>
          <Body muted>Earned {s.when} · {km(distanceKm(home, position))} from home</Body>
          {actions}
        </Card>
      );
    }

    if (kind === 'stop') {
      const s = stops.find((x) => x.id === key);
      if (!s) return null;
      return (
        <Card>
          <Eyebrow>Trip stop</Eyebrow>
          <H2>{s.name}</H2>
          <Body muted>{fixed(s.position)}</Body>
          {actions}
          <Button
            label="Remove stop"
            icon="trash"
            ghost
            onPress={() => {
              removeStop(s.id);
              setSelectedId(null);
            }}
          />
        </Card>
      );
    }

    if (kind === 'drop') {
      return (
        <Card>
          <Eyebrow>Dropped pin</Eyebrow>
          <Body muted>{fixed(position)}</Body>
          <Field label="Name this stop" placeholder="For example: Meet-up spot" value={stopName} onChangeText={setStopName} />
          <Button
            label="Add as a trip stop"
            icon="add-circle"
            onPress={() => {
              const s = addStop(stopName, position);
              setDropped(null);
              setLayers((l) => ({ ...l, stops: true }));
              setSelectedId(`stop:${s.id}`);
            }}
          />
          <Button
            label="Remove pin"
            icon="close"
            ghost
            onPress={() => {
              setDropped(null);
              setSelectedId(null);
            }}
          />
        </Card>
      );
    }
    return null;
  }
}

function MapButton({ label, icon, onPress }: { label: string; icon: IconName; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 999,
        backgroundColor: c.surface,
        opacity: pressed ? 0.8 : 1,
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 1 },
        elevation: 3,
      })}
    >
      <Ionicons name={icon} size={16} color={c.accent} />
      <Text style={{ color: c.ink, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}
