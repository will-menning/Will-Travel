// Group calendar: the trip's month, with the trip days marked and each day's events.
// It follows the trip's real dates, and you can flip to other months.
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { Text } from '@/components/Text';
import { Body, Button, Card, EmptyState, H2, Ionicons, ListItem, Row, Screen } from '@/components/ui';
import { eventLink, tripLink } from '@/lib/googleCalendar';
import { CAL_EVENTS, type CalEvent } from '@/data/sample';
import { useTrip } from '@/state/TripStore';
import { useColors } from '@/theme';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n: number) => String(n).padStart(2, '0');
const isoOf = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;


// Start over on the trip's month whenever its dates change.
export default function Calendar() {
  const { trip } = useTrip();
  return <TripCalendar key={trip?.startDate ?? 'no-dates'} />;
}

function TripCalendar() {
  const c = useColors();
  const { trip, mode } = useTrip();
  const start = trip?.startDate ?? null;
  const end = trip?.endDate ?? start;

  const [y0, m0, d0] = start ? start.split('-').map(Number) : [new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate()];
  const [month, setMonth] = useState({ y: y0, m: m0 - 1 });
  const [day, setDay] = useState(start ?? isoOf(y0, m0 - 1, d0));

  if (!trip) {
    return (
      <Screen>
        <EmptyState
          icon="calendar"
          title="No trip yet"
          body="Start or join a trip, and its days and plans will show up here."
          action="Start or join a trip"
          onAction={() => router.push('/host')}
        />
      </Screen>
    );
  }

  // Sample events in the sample trip. A real trip shows its first and last day.
  const events: CalEvent[] =
    mode === 'demo'
      ? CAL_EVENTS
      : start
        ? [
            { date: start, time: 'First day', title: `Trip to ${trip.destination} begins`, where: trip.destination },
            ...(end && end !== start ? [{ date: end, time: 'Last day', title: 'Heading home', where: trip.destination }] : []),
          ]
        : [];

  const first = new Date(month.y, month.m, 1).getDay();
  const days = new Date(month.y, month.m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const inTrip = (iso: string) => !!start && !!end && iso >= start && iso <= end;
  const dayEvents = events.filter((e) => e.date === day);
  const [, dm, dd] = day.split('-').map(Number);
  const flip = (by: number) => setMonth(({ y, m }) => ({ y: y + Math.floor((m + by) / 12), m: (m + by + 12) % 12 }));

  return (
    <Screen>
      {!start && (
        <EmptyState
          icon="calendar-outline"
          title="No dates yet"
          body="Once your group picks dates in the Plan tab, the trip days show up here."
          action="Pick dates"
          onAction={() => router.push('/plan')}
        />
      )}
      <Row style={{ justifyContent: 'space-between' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => flip(-1)} hitSlop={10} style={{ padding: 6 }}>
          <Ionicons name="chevron-back" size={22} color={c.ink} />
        </Pressable>
        <H2>{MONTHS[month.m]} {month.y}</H2>
        <Pressable accessibilityRole="button" accessibilityLabel="Next month" onPress={() => flip(1)} hitSlop={10} style={{ padding: 6 }}>
          <Ionicons name="chevron-forward" size={22} color={c.ink} />
        </Pressable>
      </Row>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <Text key={i} style={{ width: `${100 / 7}%`, textAlign: 'center', color: c.muted, fontWeight: '700' }}>{d}</Text>
        ))}
        {cells.map((d, i) => {
          const iso = d ? isoOf(month.y, month.m, d) : '';
          const picked = iso === day;
          return (
            <View key={i} style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 2 }}>
              {d && (
                <Pressable
                  onPress={() => setDay(iso)}
                  accessibilityLabel={`${MONTHS[month.m]} ${d}`}
                  accessibilityState={{ selected: picked }}
                  style={{
                    flex: 1,
                    borderRadius: 10,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: inTrip(iso) ? c.accentSoft : 'transparent',
                    borderWidth: picked ? 3 : inTrip(iso) ? 1 : 0,
                    borderColor: picked ? c.gold : c.accent,
                  }}
                >
                  <Text style={{ color: c.ink, fontWeight: '700' }}>{d}</Text>
                  {events.some((e) => e.date === iso) && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.gold }} />}
                </Pressable>
              )}
            </View>
          );
        })}
      </View>
      <Card>
        <H2>{MONTHS[dm - 1]} {dd}</H2>
        {dayEvents.length ? (
          dayEvents.map((e) => (
            <ListItem
              key={e.title}
              icon="time"
              title={`${e.time} · ${e.title}`}
              subtitle={e.where}
              right={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Add ${e.title} to Google Calendar`}
                  onPress={() => Linking.openURL(eventLink(e))}
                  hitSlop={8}
                  style={{ padding: 6 }}
                >
                  <Ionicons name="add-circle-outline" size={24} color={c.accent} />
                </Pressable>
              }
            />
          ))
        ) : (
          <Body muted>{inTrip(day) ? 'Nothing planned for this day yet.' : 'Not a trip day.'}</Body>
        )}
      </Card>
      {start && (
        <Card>
          <H2>Google Calendar</H2>
          <Body muted>Put the trip in your own Google Calendar. To add one plan, tap the plus next to it above.</Body>
          <Button
            label="Add trip to Google Calendar"
            icon="logo-google"
            ghost
            onPress={() => Linking.openURL(tripLink(trip.destination, start, end ?? start))}
          />
        </Card>
      )}
    </Screen>
  );
}
