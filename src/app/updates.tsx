// Updates: notifications about the trip.
import { useEffect } from 'react';
import { View } from 'react-native';
import { Card, ListItem, Screen, type IconName } from '@/components/ui';
import { useTrip } from '@/state/TripStore';
import { useColors } from '@/theme';

export default function Updates() {
  const c = useColors();
  const { updates, markUpdatesRead } = useTrip();
  useEffect(() => {
    const t = setTimeout(markUpdatesRead, 1500);
    return () => clearTimeout(t);
  }, [markUpdatesRead]);

  return (
    <Screen>
      <Card>
        {updates.map((u) => (
          <ListItem
            key={u.id}
            icon={u.icon as IconName}
            title={u.text}
            subtitle={u.time}
            right={u.unread ? <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: c.danger }} /> : undefined}
          />
        ))}
      </Card>
    </Screen>
  );
}
