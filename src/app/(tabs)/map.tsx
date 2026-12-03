// Map: a simple sketch of Lisbon with places and where each teammate is.
// This will be swapped for a real map (Mapbox or Google Maps) later.
import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { Avatar, Body, Card, Eyebrow, H2, ListItem, Screen } from '@/components/ui';
import { PLACES, TEAM_SPOTS, member } from '@/data/sample';
import { radius, useColors } from '@/theme';

export default function MapScreen() {
  const c = useColors();
  const [sel, setSel] = useState<string>('B');
  const place = PLACES.find((p) => p.id === sel);
  const online = TEAM_SPOTS.filter((s) => !s.off);

  return (
    <Screen>
      <View style={{ borderRadius: radius, overflow: 'hidden', borderWidth: 1, borderColor: c.line }}>
        <Svg width="100%" height={undefined} viewBox="0 0 400 300" style={{ aspectRatio: 4 / 3 }}>
          <Rect x={0} y={0} width={400} height={300} fill={c.land} />
          <Path d="M0 250 Q120 230 200 262 T400 240 L400 300 L0 300 Z" fill={c.water} />
          <Path d="M300 40 Q330 20 370 50 Q360 90 320 80 Z" fill={c.park} />
          <Path d="M20 225 L140 200 L260 210 L390 195 M60 150 L-20 -40 M140 200 L150 40 M260 210 L300 70 M40 80 L340 120" stroke={c.road} strokeWidth={4} fill="none" />
          {PLACES.map((p) => (
            <G key={p.id} onPress={() => setSel(p.id)}>
              <Circle cx={p.x} cy={p.y} r={14} fill={sel === p.id ? c.gold : c.accent} stroke={c.surface} strokeWidth={3} />
              <SvgText x={p.x} y={p.y + 5} fontSize={14} fontWeight="700" fill="#fff" textAnchor="middle">{p.id}</SvgText>
            </G>
          ))}
          {online.map((s) => {
            const m = member(s.id);
            return (
              <G key={s.id}>
                <Circle cx={s.x} cy={s.y} r={9} fill={m?.color} stroke="#fff" strokeWidth={2} />
                <SvgText x={s.x} y={(s.y ?? 0) + 4} fontSize={10} fontWeight="700" fill="#fff" textAnchor="middle">{m?.name[0]}</SvgText>
              </G>
            );
          })}
        </Svg>
      </View>
      <Body muted>Sample map for now. Real locations and a zoomable map come next.</Body>

      {place && (
        <Card>
          <Eyebrow>{place.kind}</Eyebrow>
          <H2>{place.name}</H2>
          <Text style={{ color: c.gold, fontSize: 16 }}>★ {place.rating}</Text>
          <Body muted>Getting in: {place.access}</Body>
          <Body>“{place.review[1]}” — {place.review[0]}</Body>
        </Card>
      )}

      <Card>
        <H2>Your team</H2>
        {TEAM_SPOTS.map((s) => {
          const m = member(s.id);
          return (
            <ListItem
              key={s.id}
              title={s.id === 'jesse' ? 'You' : m?.name ?? s.id}
              subtitle={s.off ? 'Location sharing is off' : `Near ${s.near} · ${s.seen}`}
              right={<Avatar id={s.id} size={34} name={m?.name} color={m?.color} />}
            />
          );
        })}
      </Card>
    </Screen>
  );
}
