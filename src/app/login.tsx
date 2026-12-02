// Sign-in screen. For now any name signs you in. Real accounts come with the backend.
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, TextInput, View } from 'react-native';
import { Logo } from '@/components/Logo';
import { Body, Button } from '@/components/ui';
import { useTrip } from '@/state/TripStore';
import { useColors } from '@/theme';

export default function Login() {
  const c = useColors();
  const { signIn } = useTrip();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const go = () => {
    signIn(name);
    router.replace('/');
  };

  const input = {
    minHeight: 50,
    borderWidth: 1,
    borderColor: c.muted,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 17,
    color: c.ink,
    backgroundColor: c.surface,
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
        <Button label="Continue with Apple" icon="logo-apple" ghost onPress={go} />
        <Button label="Continue with Google" icon="logo-google" ghost onPress={go} />
        <Text style={{ textAlign: 'center', color: c.muted, fontWeight: '700' }}>or</Text>
        <TextInput placeholder="Your name" placeholderTextColor={c.muted} value={name} onChangeText={setName} style={input} />
        <TextInput
          placeholder="Email"
          placeholderTextColor={c.muted}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          style={input}
        />
        <Button label="Sign in" onPress={go} />
        <Body muted>Sign-in is pretend for now. Nothing is sent anywhere.</Body>
      </View>
    </KeyboardAvoidingView>
  );
}
