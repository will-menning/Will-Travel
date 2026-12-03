// Home: the next trip, its countdown, and shortcuts.
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Avatar, Body, Button, Card, Eyebrow, H2, Ionicons, Row, SampleBanner, Screen, type IconName } from '@/components/ui';
import { MEMBERS, TRIP } from '@/data/sample';
import { STEP_NAMES, useTrip } from '@/state/TripStore';
import { brand, radius, useColors } from '@/theme';

const daysUntil = (iso: string) =>
  Math.max(0, Math.ceil((new Date(iso + 'T12:00').getTime() - Date.now()) / 86_400_000));

export default function Home() {
  const c = useColors();
  const { steps, myName } = useTrip();

  const tiles: { label: string; sub: string; icon: IconName; go: () => void }[] = [
    { label: 'Calendar', sub: 'Trip days and events', icon: 'calendar', go: () => router.push('/calendar') },
    { label: 'Host a trip', sub: 'Start a new plan', icon: 'add-circle', go: () => router.push('/host') },
    { label: 'Find flights', sub: 'Best prices for everyone', icon: 'airplane', go: () => router.push('/flights') },
    { label: 'Map', sub: 'Where everyone is', icon: 'map', go: () => router.push('/map') },
  ];

  return (
    <Screen>
      <Body muted>Hi {myName} 👋</Body>

      <View style={{ backgroundColor: brand.teal, borderRadius: 18, padding: 18, gap: 12 }}>
        <Text style={{ color: '#fff', opacity: 0.9, fontWeight: '700', letterSpacing: 1, fontSize: 13 }}>
          NEXT TRIP
        </Text>
        <Text style={{ color: '#fff', fontSize: 26, fontWeight: '700' }}>{TRIP.destination}</Text>
        <Text style={{ color: '#fff' }}>{TRIP.datesLabel}</Text>
        <Text style={{ color: '#fff', fontSize: 34, fontWeight: '700' }}>
          {daysUntil(TRIP.startDate)} <Text style={{ fontSize: 18 }}>days to go</Text>
        </Text>
        <Row>
          <View style={{ flexDirection: 'row' }}>
            {MEMBERS.slice(0, 6).map((m, i) => (
              <View key={m.id} style={{ marginLeft: i ? -8 : 0, borderWidth: 2, borderColor: '#fff', borderRadius: 16 }}>
                <Avatar id={m.id} size={28} />
              </View>
            ))}
          </View>
          <Text style={{ color: '#fff', fontWeight: '700' }}>{MEMBERS.length} going</Text>
        </Row>
        <View style={{ flexDirection: 'row', gap: 5 }}>
          {steps.map((s, i) => (
            <View key={i} style={{ flex: 1, gap: 4 }}>
              <View
                style={{
                  height: 7,
                  borderRadius: 9,
                  backgroundColor: s === 'done' ? '#fff' : s === 'current' ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.22)',
                }}
              />
              <Text style={{ color: '#fff', fontSize: 12 }}>{STEP_NAMES[i]}</Text>
            </View>
          ))}
        </View>
        <Pressable
          onPress={() => router.push('/plan')}
          style={{ backgroundColor: '#fff', borderRadius: 14, minHeight: 46, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={{ color: brand.teal, fontWeight: '700', fontSize: 16 }}>Continue planning</Text>
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {tiles.map((t) => (
          <Pressable
            key={t.label}
            onPress={t.go}
            style={{
              width: '47.5%',
              minHeight: 96,
              backgroundColor: c.surface,
              borderColor: c.line,
              borderWidth: 1,
              borderRadius: radius,
              padding: 14,
              justifyContent: 'space-between',
            }}
          >
            <Ionicons name={t.icon} size={26} color={c.accent} />
            <View>
              <Text style={{ color: c.ink, fontWeight: '700', fontSize: 16 }}>{t.label}</Text>
              <Text style={{ color: c.muted, fontSize: 14 }}>{t.sub}</Text>
            </View>
          </Pressable>
        ))}
      </View>

      <Card>
        <Eyebrow>Support Will Travel</Eyebrow>
        <H2>No ads, ever</H2>
        <Body muted>Will Travel is paid for by people who use it. Donations help keep it that way.</Body>
        <Button label="Donate (coming soon)" icon="heart" ghost onPress={() => {}} disabled />
      </Card>

      <SampleBanner />
    </Screen>
  );
}
