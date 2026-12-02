// Profile: home country, stats, passport stamps, and achievements.
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Avatar, Body, Button, Card, Eyebrow, H1, H2, Ionicons, Row, Screen, type IconName } from '@/components/ui';
import { ACHIEVEMENTS, STAMPS, member, ME_ID } from '@/data/sample';
import { useTrip } from '@/state/TripStore';
import { radius, useColors } from '@/theme';

export default function Me() {
  const c = useColors();
  const { myName, signOut } = useTrip();
  const me = member(ME_ID)!;
  const earned = ACHIEVEMENTS.filter((a) => a.earned);

  return (
    <Screen>
      <Row>
        <Avatar id={ME_ID} size={84} name={myName} />
        <View style={{ flex: 1 }}>
          <H1>{myName}</H1>
          <Body muted>🏠 {me.city}, {me.country}</Body>
        </View>
      </Row>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[
          [STAMPS.length, 'Places'],
          [earned.length, 'Badges'],
          [3, 'Trips hosted'],
        ].map(([n, l]) => (
          <Card key={l} style={{ flex: 1, alignItems: 'center', gap: 2 }}>
            <Text style={{ color: c.ink, fontSize: 26, fontWeight: '700' }}>{n}</Text>
            <Text style={{ color: c.muted }}>{l}</Text>
          </Card>
        ))}
      </View>

      <View style={{ gap: 10 }}>
        <H2>Passport stamps</H2>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {STAMPS.map((s) => (
            <View key={s.city} style={{ width: '31%', borderWidth: 1, borderColor: c.gold, borderRadius: radius, padding: 10, alignItems: 'center', gap: 4, backgroundColor: c.surface }}>
              <View style={{ width: 46, height: 46, borderRadius: 23, borderWidth: 3, borderColor: c.gold, backgroundColor: c.goldSoft, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-10deg' }] }}>
                <Ionicons name="location" size={22} color={c.gold} />
              </View>
              <Text style={{ color: c.ink, fontWeight: '700', textAlign: 'center' }}>{s.city}</Text>
              <Text style={{ color: c.muted, fontSize: 12 }}>{s.when}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <H2>Achievements</H2>
        {ACHIEVEMENTS.map((a) => (
          <Card key={a.id} style={{ flexDirection: 'row', alignItems: 'center', borderColor: a.earned ? c.gold : c.line }}>
            <View style={{ width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: a.earned ? c.goldSoft : c.bg, borderWidth: 3, borderStyle: a.earned ? 'solid' : 'dashed', borderColor: a.earned ? c.gold : c.line }}>
              <Ionicons name={a.icon as IconName} size={24} color={a.earned ? c.gold : c.muted} />
            </View>
            <View style={{ flex: 1 }}>
              <Body bold>{a.name}</Body>
              <Body muted>{a.how}</Body>
              <Eyebrow>{a.earned ? `Earned ${a.earned}` : a.progress}</Eyebrow>
            </View>
          </Card>
        ))}
      </View>

      <Button label="Sign out" ghost icon="log-out" onPress={() => { signOut(); router.replace('/login'); }} />
    </Screen>
  );
}
