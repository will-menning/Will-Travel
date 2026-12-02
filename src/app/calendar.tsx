// Group calendar for the trip month, with each day's events.
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Body, Card, H2, ListItem, Screen } from '@/components/ui';
import { CAL_EVENTS, TRIP } from '@/data/sample';
import { useColors } from '@/theme';

const YEAR = 2027;
const MONTH = 4; // May (months count from 0)

export default function Calendar() {
  const c = useColors();
  const [day, setDay] = useState(11);
  const first = new Date(YEAR, MONTH, 1).getDay();
  const days = new Date(YEAR, MONTH + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const iso = (d: number) => `${YEAR}-05-${String(d).padStart(2, '0')}`;
  const inTrip = (d: number) => iso(d) >= TRIP.startDate && iso(d) <= TRIP.endDate;
  const events = CAL_EVENTS.filter((e) => e.date === iso(day));

  return (
    <Screen>
      <H2>May 2027</H2>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <Text key={i} style={{ width: `${100 / 7}%`, textAlign: 'center', color: c.muted, fontWeight: '700' }}>{d}</Text>
        ))}
        {cells.map((d, i) => (
          <View key={i} style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 2 }}>
            {d && (
              <Pressable
                onPress={() => setDay(d)}
                accessibilityLabel={`May ${d}`}
                style={{
                  flex: 1,
                  borderRadius: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: inTrip(d) ? c.accentSoft : 'transparent',
                  borderWidth: day === d ? 3 : inTrip(d) ? 1 : 0,
                  borderColor: day === d ? c.gold : c.accent,
                }}
              >
                <Text style={{ color: c.ink, fontWeight: '700' }}>{d}</Text>
                {CAL_EVENTS.some((e) => e.date === iso(d)) && (
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.gold }} />
                )}
              </Pressable>
            )}
          </View>
        ))}
      </View>
      <Card>
        <H2>May {day}</H2>
        {events.length ? (
          events.map((e) => <ListItem key={e.title} icon="time" title={`${e.time} · ${e.title}`} subtitle={e.where} />)
        ) : (
          <Body muted>Nothing planned yet.</Body>
        )}
      </Card>
    </Screen>
  );
}
