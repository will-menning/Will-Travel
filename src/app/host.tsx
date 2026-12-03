// Start a new group trip, or join one with an invite code.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Body, Button, Card, Field, H2, Screen, attempt } from '@/components/ui';
import { useTrip } from '@/state/TripStore';
import { useColors } from '@/theme';

const TYPES = ['City', 'Beach', 'Nature'];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'MXN'];

function Choice({ items, value, onChange }: { items: string[]; value: string; onChange: (v: string) => void }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {items.map((t) => (
        <Pressable
          key={t}
          onPress={() => onChange(t)}
          accessibilityRole="radio"
          accessibilityState={{ selected: value === t }}
          style={{ flexGrow: 1, minWidth: 80, minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: value === t ? c.accent : c.line, backgroundColor: value === t ? c.accent : c.surface }}
        >
          <Text style={{ color: value === t ? c.onAccent : c.ink, fontWeight: '700' }}>{t}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function Host() {
  const { createTrip, joinTrip, mode } = useTrip();
  const [dest, setDest] = useState('');
  const [type, setType] = useState('City');
  const [currency, setCurrency] = useState('USD');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  const go = async (fn: () => Promise<void>, title: string) => {
    setBusy(true);
    const ok = await attempt(fn, title);
    setBusy(false);
    if (ok) router.replace('/');
  };

  return (
    <Screen>
      <Card>
        <H2>Start a trip</H2>
        <Field label="Where to?" placeholder="City or place" value={dest} onChangeText={setDest} />
        <Body bold>Kind of trip</Body>
        <Choice items={TYPES} value={type} onChange={setType} />
        <Body bold>Money for shared bills</Body>
        <Choice items={CURRENCIES} value={currency} onChange={setCurrency} />
        <Button label="Create trip" icon="add" disabled={!dest.trim() || busy} onPress={() => go(() => createTrip(dest.trim(), type, currency), 'Couldn’t create the trip')} />
        <Body muted>You’ll be the organizer. Next, share the invite code with your group.</Body>
      </Card>

      <Card>
        <H2>Join a trip</H2>
        <Field
          label="Invite code"
          placeholder="6 letters, like K7Q2XD"
          autoCapitalize="characters"
          value={code}
          onChangeText={(t) => setCode(t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
          style={{ letterSpacing: 4, fontSize: 22 }}
        />
        <Button label="Join trip" icon="enter" ghost disabled={code.length !== 6 || busy || mode === 'demo'} onPress={() => go(() => joinTrip(code), 'Couldn’t join')} />
        {mode === 'demo' && <Body muted>Joining works once the backend is connected.</Body>}
      </Card>
    </Screen>
  );
}
