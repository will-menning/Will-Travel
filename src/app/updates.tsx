// Updates: notifications about the trip.
import { useEffect } from 'react';
import { View } from 'react-native';
import { Body, Card, ListItem, Screen, type IconName } from '@/components/ui';
import { timeLabel } from '@/lib/dates';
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
        {updates.length === 0 && <Body muted>Nothing new yet. Updates appear here when your group votes, chats, or adds bills.</Body>}
        {updates.map((u) => (
          <ListItem
            key={u.id}
            icon={u.icon as IconName}
            title={u.text}
            subtitle={timeLabel(u.at)}
            right={u.unread ? <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: c.danger }} /> : undefined}
          />
        ))}
      </Card>
    </Screen>
  );
}
