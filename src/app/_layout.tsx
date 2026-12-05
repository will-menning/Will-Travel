// The root of the app. Shows the loading screen, then the screens below.
import { Lexend_400Regular, Lexend_500Medium, Lexend_600SemiBold, Lexend_700Bold, useFonts } from '@expo-google-fonts/lexend';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { LoadingScreen } from '@/components/LoadingScreen';
import { TripProvider } from '@/state/TripStore';
import { font, useColors } from '@/theme';

export default function RootLayout() {
  const [loading, setLoading] = useState(true);
  const done = useCallback(() => setLoading(false), []);
  const c = useColors();
  // Load Lexend while the loading screen plays. Text falls back to the system font until it's ready.
  useFonts({ Lexend_400Regular, Lexend_500Medium, Lexend_600SemiBold, Lexend_700Bold });

  if (loading) return <LoadingScreen onDone={done} />;

  return (
    <TripProvider>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.surface },
          headerTintColor: c.ink,
          headerTitleStyle: { fontFamily: font.semibold },
          headerBackButtonDisplayMode: 'minimal',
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
        <Stack.Screen name="places" options={{ title: 'Discover places' }} />
      </Stack>
    </TripProvider>
  );
}
