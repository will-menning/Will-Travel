// The root of the app. Shows the loading screen, then the screens below.
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { LoadingScreen } from '@/components/LoadingScreen';
import { TripProvider } from '@/state/TripStore';
import { useColors } from '@/theme';

export default function RootLayout() {
  const [loading, setLoading] = useState(true);
  const done = useCallback(() => setLoading(false), []);
  const c = useColors();

  if (loading) return <LoadingScreen onDone={done} />;

  return (
    <TripProvider>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.surface },
          headerTintColor: c.ink,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: c.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="calendar" options={{ title: 'Calendar' }} />
        <Stack.Screen name="updates" options={{ title: 'Updates' }} />
        <Stack.Screen name="friends" options={{ title: 'Friends' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="host" options={{ title: 'Start or join a trip' }} />
        <Stack.Screen name="profile" options={{ title: 'Your profile' }} />
        <Stack.Screen name="money" options={{ title: 'Shared bills' }} />
        <Stack.Screen name="flights" options={{ title: 'Find flights' }} />
      </Stack>
    </TripProvider>
  );
}
