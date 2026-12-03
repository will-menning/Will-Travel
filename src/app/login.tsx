// Sign-in screen.
// Live mode: type your email, get a 6-digit code by email, type it in. No passwords.
// Demo mode: type a name and look around the sample trip.
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { Logo } from '@/components/Logo';
import { Body, Button, Field, attempt } from '@/components/ui';
import { useTrip } from '@/state/TripStore';
import { useColors } from '@/theme';

export default function Login() {
  const c = useColors();
  const { mode, signInDemo, sendCode, verifyCode } = useTrip();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const validEmail = /^\S+@\S+\.\S+$/.test(email.trim());

  const run = async (fn: () => Promise<unknown>, title: string) => {
    setBusy(true);
    const ok = await attempt(fn, title);
    setBusy(false);
    return ok;
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: c.bg, justifyContent: 'center', padding: 24 }}
    >
      <View style={{ gap: 16, maxWidth: 420, width: '100%', alignSelf: 'center' }}>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Logo size={72} color={c.accent} stopFill={c.bg} />
          <Text style={{ fontSize: 30, fontWeight: '700', color: c.ink }}>
            will <Text style={{ color: c.gold }}>travel</Text>
          </Text>
          <Body muted>Plan group trips without the chaos.</Body>
        </View>

        {mode === 'demo' ? (
          <>
            <Field placeholder="Your name" value={name} onChangeText={setName} onSubmitEditing={() => { signInDemo(name); router.replace('/'); }} />
            <Button label="Look around the sample trip" onPress={() => { signInDemo(name); router.replace('/'); }} />
            <Body muted>Demo mode: nothing is saved. Connect the backend to sign in for real.</Body>
          </>
        ) : !sent ? (
          <>
            <Field
              label="Your email"
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              onSubmitEditing={() => validEmail && run(() => sendCode(email), 'Couldn’t send the code').then((ok) => ok && setSent(true))}
            />
            <Button
              label={busy ? 'Sending…' : 'Email me a sign-in code'}
              icon="mail"
              disabled={!validEmail || busy}
              onPress={async () => {
                if (await run(() => sendCode(email), 'Couldn’t send the code')) setSent(true);
              }}
            />
            <Body muted>No password needed. New here? This makes your account too.</Body>
          </>
        ) : (
          <>
            <Body>We sent a 6-digit code to <Body bold>{email.trim()}</Body>. It can take a minute to arrive.</Body>
            <Body muted>If the email has a “Sign in” link instead of a code, copy the link and paste it here.</Body>
            <Field
              label="Code from the email"
              placeholder="123456"
              value={code}
              onChangeText={(t) => setCode(t.includes('token=') ? t.trim() : t.replace(/\D/g, '').slice(0, 8))}
              keyboardType={Platform.OS === 'web' ? 'default' : 'number-pad'}
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              style={code.includes('token=') ? { fontSize: 14 } : { fontSize: 24, letterSpacing: 6, textAlign: 'center' }}
            />
            <Button
              label={busy ? 'Checking…' : 'Sign in'}
              disabled={code.length < 6 || busy}
              onPress={async () => {
                if (await run(() => verifyCode(email, code), 'That code didn’t work')) router.replace('/');
              }}
            />
            <Button label="Use a different email" ghost onPress={() => { setSent(false); setCode(''); }} />
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
