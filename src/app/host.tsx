// Host a trip: start a new group trip.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Body, Button, Card, H2, Screen } from '@/components/ui';
import { useColors } from '@/theme';

const TYPES = ['City', 'Beach', 'Nature'];

export default function Host() {
  const c = useColors();
  const [dest, setDest] = useState('');
  const [type, setType] = useState('City');
  const [saved, setSaved] = useState(false);

  return (
    <Screen>
      <Card>
        <H2>Where to?</H2>
        <TextInput
          value={dest}
          onChangeText={setDest}
          placeholder="City or place"
          placeholderTextColor={c.muted}
          style={{ minHeight: 50, borderWidth: 1, borderColor: c.muted, borderRadius: 12, paddingHorizontal: 14, fontSize: 17, color: c.ink }}
        />
        <Body bold>Kind of trip</Body>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {TYPES.map((t) => (
            <Pressable
              key={t}
              onPress={() => setType(t)}
              accessibilityState={{ selected: type === t }}
              style={{ flex: 1, minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: type === t ? c.accent : c.line, backgroundColor: type === t ? c.accent : c.surface }}
            >
              <Text style={{ color: type === t ? c.onAccent : c.ink, fontWeight: '700' }}>{t}</Text>
            </Pressable>
          ))}
        </View>
        <Button label="Create trip" icon="add" disabled={!dest.trim()} onPress={() => setSaved(true)} />
      </Card>
      {saved && (
        <Card>
          <H2>{dest} is ready</H2>
          <Body muted>Next, invite your group and pick dates. Saving trips for real comes with the backend.</Body>
          <Button label="Back home" ghost onPress={() => router.back()} />
        </Card>
      )}
    </Screen>
  );
}
