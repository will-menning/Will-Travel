// Settings: notifications, privacy, and parental controls.
import { Switch, View } from 'react-native';
import { Text } from '@/components/Text';
import { Card, H2, Screen } from '@/components/ui';
import { usePref } from '@/lib/prefs';
import { useColors } from '@/theme';

type Toggle = { key: string; label: string; hint: string };
const GROUPS: { title: string; items: Toggle[] }[] = [
  {
    title: 'Notifications',
    items: [
      { key: 'chat', label: 'Team chat', hint: 'New messages from your group' },
      { key: 'plan', label: 'Plan changes', hint: 'Votes, bookings, and new dates' },
      { key: 'bills', label: 'Bills', hint: 'When someone adds a shared cost' },
      { key: 'quiet', label: 'Quiet hours', hint: 'No alerts from 10 PM to 7 AM' },
    ],
  },
  {
    title: 'Privacy',
    items: [
      { key: 'share', label: 'Share my location', hint: 'Only with people on the same trip' },
      { key: 'online', label: 'Show when I’m online', hint: 'Friends see a green dot' },
    ],
  },
  {
    title: 'Parental controls',
    items: [
      { key: 'pc', label: 'Child account', hint: 'Limit messages and spending for a child’s account' },
    ],
  },
];

const DEFAULTS: Record<string, boolean> = { chat: true, plan: true, bills: true, quiet: true, share: true, online: true, pc: false };

export default function Settings() {
  const c = useColors();
  const [on, setOn] = usePref<Record<string, boolean>>('waywil:settings', DEFAULTS);
  return (
    <Screen>
      {GROUPS.map((g) => (
        <Card key={g.title}>
          <H2>{g.title}</H2>
          {g.items.map((t) => (
            <View key={t.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.ink, fontWeight: '700', fontSize: 16 }}>{t.label}</Text>
                <Text style={{ color: c.muted }}>{t.hint}</Text>
              </View>
              <Switch
                value={on[t.key] ?? DEFAULTS[t.key]}
                onValueChange={(v) => setOn({ ...on, [t.key]: v })}
                trackColor={{ true: c.accent, false: c.line }}
                accessibilityLabel={t.label}
              />
            </View>
          ))}
        </Card>
      ))}
    </Screen>
  );
}
