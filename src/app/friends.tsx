// Friends: the people you travel with. Add, edit, or remove anyone on your list.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/Text';
import { Avatar, Body, Button, Card, Field, H2, Ionicons, Row, Screen, attempt } from '@/components/ui';
import { FRIENDS } from '@/data/sample';
import { useFriends, type Friend, type FriendFields } from '@/state/friends';
import { useTrip } from '@/state/TripStore';
import { useColors } from '@/theme';

const BLANK: FriendFields = { name: '', country: '', city: '', note: '' };

export default function Friends() {
  const c = useColors();
  const { mode } = useTrip();
  const { friends, loading, add, update, remove } = useFriends();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [handled, setHandled] = useState<string[]>([]);

  // Sample friend requests, shown only in demo mode.
  const requests = mode === 'demo' ? FRIENDS.filter((f) => ['noah', 'elena'].includes(f.id) && !handled.includes(f.id)) : [];

  return (
    <Screen>
      {requests.length > 0 && (
        <Card>
          <H2>Requests</H2>
          {requests.map((r) => (
            <Row key={r.id}>
              <Avatar id={r.id} name={r.name} color={r.color} />
              <View style={{ flex: 1 }}>
                <Body bold>{r.name}</Body>
                <Body muted>{r.country}</Body>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Decline ${r.name}`} onPress={() => setHandled([...handled, r.id])} hitSlop={8} style={{ padding: 8 }}>
                <Ionicons name="close" size={22} color={c.muted} />
              </Pressable>
              <Button
                label="Accept"
                onPress={async () => {
                  if (await attempt(() => add({ name: r.name, country: r.country, city: '', note: '' }), 'Couldn’t add friend')) setHandled([...handled, r.id]);
                }}
              />
            </Row>
          ))}
        </Card>
      )}

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <H2>Your friends</H2>
          <Body muted>{friends.length}</Body>
        </Row>

        {loading && <Body muted>Loading your friends…</Body>}
        {!loading && friends.length === 0 && !adding && <Body muted>No friends yet. Add the people you travel with so you can invite them to trips.</Body>}

        {friends.map((f) =>
          editing === f.id ? (
            <FriendForm
              key={f.id}
              initial={f}
              saveLabel="Save changes"
              onCancel={() => setEditing(null)}
              onSave={async (fields) => {
                if (await attempt(() => update(f.id, fields), 'Couldn’t save changes')) setEditing(null);
              }}
              onRemove={async () => {
                if (await attempt(() => remove(f.id), 'Couldn’t remove friend')) setEditing(null);
              }}
            />
          ) : (
            <FriendRow key={f.id} f={f} onEdit={() => { setAdding(false); setEditing(f.id); }} />
          ),
        )}

        {adding ? (
          <FriendForm
            initial={BLANK}
            saveLabel="Add friend"
            onCancel={() => setAdding(false)}
            onSave={async (fields) => {
              if (await attempt(() => add(fields), 'Couldn’t add friend')) setAdding(false);
            }}
          />
        ) : (
          <Button label="Add a friend" icon="person-add" ghost onPress={() => { setEditing(null); setAdding(true); }} />
        )}
      </Card>
    </Screen>
  );
}

function FriendRow({ f, onEdit }: { f: Friend; onEdit: () => void }) {
  const c = useColors();
  const where = [f.city, f.country].filter(Boolean).join(', ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Edit ${f.name}`}
      onPress={onEdit}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8, opacity: pressed ? 0.7 : 1 })}
    >
      <Avatar id={f.id} name={f.name} color={f.color} size={42} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.ink, fontWeight: '700', fontSize: 16 }}>{f.name}</Text>
        {where ? <Text style={{ color: c.muted, fontSize: 14 }}>{where}</Text> : null}
        {f.note ? <Text style={{ color: c.muted, fontSize: 14, fontStyle: 'italic' }}>{f.note}</Text> : null}
      </View>
      <Ionicons name="create-outline" size={20} color={c.muted} />
    </Pressable>
  );
}

function FriendForm({
  initial,
  saveLabel,
  onSave,
  onCancel,
  onRemove,
}: {
  initial: FriendFields;
  saveLabel: string;
  onSave: (f: FriendFields) => Promise<void>;
  onCancel: () => void;
  onRemove?: () => Promise<void>;
}) {
  const c = useColors();
  const [f, setF] = useState<FriendFields>({ name: initial.name, country: initial.country, city: initial.city, note: initial.note });
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const set = (k: keyof FriendFields) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    await fn();
    setBusy(false);
  };

  return (
    <View style={{ gap: 12, borderWidth: 1, borderColor: c.accent, borderRadius: 14, padding: 14, backgroundColor: c.bg }}>
      <Field label="Name" placeholder="What you call them" value={f.name} onChangeText={set('name')} autoFocus={!initial.name} />
      <Field label="Home country" placeholder="e.g. Canada" value={f.country} onChangeText={set('country')} />
      <Field label="Home city" placeholder="e.g. Toronto" value={f.city} onChangeText={set('city')} />
      <Field label="Note (optional)" placeholder="e.g. college roommate" value={f.note} onChangeText={set('note')} />
      <Row style={{ flexWrap: 'wrap' }}>
        <View style={{ flexGrow: 1 }}>
          <Button label={busy ? 'Saving…' : saveLabel} disabled={!f.name.trim() || busy} onPress={() => run(() => onSave(f))} />
        </View>
        <View style={{ flexGrow: 1 }}>
          <Button label="Cancel" ghost onPress={onCancel} />
        </View>
      </Row>
      {onRemove &&
        (confirmRemove ? (
          <View style={{ gap: 8 }}>
            <Body>Remove {initial.name} from your friends?</Body>
            <Row>
              <Pressable
                accessibilityRole="button"
                onPress={() => run(onRemove)}
                style={{ flex: 1, minHeight: 46, borderRadius: 14, backgroundColor: c.danger, alignItems: 'center', justifyContent: 'center' }}
              >
                <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>Remove</Text>
              </Pressable>
              <View style={{ flex: 1 }}>
                <Button label="Keep" ghost onPress={() => setConfirmRemove(false)} />
              </View>
            </Row>
          </View>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => setConfirmRemove(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', padding: 6 }}>
            <Ionicons name="trash-outline" size={18} color={c.danger} />
            <Text style={{ color: c.danger, fontWeight: '700', fontSize: 15 }}>Remove friend</Text>
          </Pressable>
        ))}
    </View>
  );
}
