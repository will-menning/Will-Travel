// The bottom tab bar: Home, Plan, Chat, Map, Me.
import { Redirect, router } from 'expo-router';
import { Tabs } from 'expo-router/tabs';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/Text';
import { HeaderLogo, LogoJoke } from '@/components/HeaderLogo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, type IconName } from '@/components/ui';
import { useTrip } from '@/state/TripStore';
import { font, useColors } from '@/theme';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home' },
  { name: 'plan', title: 'Plan', icon: 'list' },
  { name: 'chat', title: 'Chat', icon: 'chatbubbles' },
  { name: 'map', title: 'Map', icon: 'map' },
  { name: 'me', title: 'Me', icon: 'person-circle' },
];

function HeaderButtons() {
  const c = useColors();
  const { updates } = useTrip();
  const unread = updates.filter((u) => u.unread).length;
  return (
    <View style={{ flexDirection: 'row', gap: 6, marginRight: 12 }}>
      <Pressable accessibilityLabel="Friends" onPress={() => router.push('/friends')} hitSlop={8} style={{ padding: 6 }}>
        <Ionicons name="people" size={24} color={c.ink} />
      </Pressable>
      <Pressable
        accessibilityLabel={`Updates, ${unread} unread`}
        onPress={() => router.push('/updates')}
        hitSlop={8}
        style={{ padding: 6 }}
      >
        <Ionicons name="notifications" size={24} color={c.ink} />
        {unread > 0 && (
          <View
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              minWidth: 18,
              height: 18,
              borderRadius: 9,
              backgroundColor: c.danger,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{unread}</Text>
          </View>
        )}
      </Pressable>
      <Pressable accessibilityLabel="Settings" onPress={() => router.push('/settings')} hitSlop={8} style={{ padding: 6 }}>
        <Ionicons name="settings" size={24} color={c.ink} />
      </Pressable>
    </View>
  );
}

export default function TabsLayout() {
  const c = useColors();
  const { ready, signedIn, needsProfile } = useTrip();
  const insets = useSafeAreaInsets();
  if (!ready) return <View style={{ flex: 1, backgroundColor: c.bg }} />;
  if (!signedIn) return <Redirect href="/login" />;
  if (needsProfile) return <Redirect href="/profile" />;

  return (
    <View style={{ flex: 1 }}>
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: c.surface },
        headerTintColor: c.ink,
        headerTitleStyle: { fontFamily: font.semibold },
        headerLeft: () => <HeaderLogo />,
        headerRight: () => <HeaderButtons />,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.line },
        tabBarLabelStyle: { fontFamily: font.medium },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color, size }) => <Ionicons name={t.icon} size={size} color={color as string} />,
          }}
        />
      ))}
    </Tabs>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: insets.top + 62 }}>
        <LogoJoke />
      </View>
    </View>
  );
}
