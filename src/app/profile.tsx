// Edit your profile: name, home, and how friends can pay you back.
// New accounts land here first to fill in their name.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Body, Button, Card, Field, H2, Screen, attempt } from '@/components/ui';
import { useTrip } from '@/state/TripStore';

export default function Profile() {
  const { me, saveProfile, needsProfile } = useTrip();
  const [f, setF] = useState({ name: '', country: '', city: '', venmo: '', paypal: '', cashtag: '' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (me) setF({ name: me.name === 'New traveler' ? '' : me.name, country: me.country, city: me.city, venmo: me.venmo ?? '', paypal: me.paypal ?? '', cashtag: me.cashtag ?? '' });
  }, [me]);

  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  return (
    <Screen>
      <Card>
        <H2>{needsProfile ? 'Welcome! Tell us about you' : 'About you'}</H2>
        <Field label="Your name" placeholder="What your group calls you" value={f.name} onChangeText={set('name')} />
        <Field label="Home country" placeholder="e.g. United States" value={f.country} onChangeText={set('country')} />
        <Field label="Home city" placeholder="e.g. Boston" value={f.city} onChangeText={set('city')} />
      </Card>
      <Card>
        <H2>Get paid back</H2>
        <Body muted>When someone owes you money, Will Travel opens their payment app with your name and the amount filled in. Add any you use. Will Travel never touches the money.</Body>
        <Field label="Venmo username" placeholder="without the @" autoCapitalize="none" value={f.venmo} onChangeText={set('venmo')} />
        <Field label="PayPal.me name" placeholder="paypal.me/…" autoCapitalize="none" value={f.paypal} onChangeText={set('paypal')} />
        <Field label="Cash App $cashtag" placeholder="without the $" autoCapitalize="none" value={f.cashtag} onChangeText={set('cashtag')} />
      </Card>
      <Button
        label={busy ? 'Saving…' : 'Save'}
        disabled={!f.name.trim() || busy}
        onPress={async () => {
          setBusy(true);
          const ok = await attempt(() => saveProfile(f), 'Couldn’t save your profile');
          setBusy(false);
          if (ok) {
            if (router.canGoBack()) router.back();
            else router.replace('/');
          }
        }}
      />
    </Screen>
  );
}
