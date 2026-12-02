// Team chat with a dinner poll, emoji reactions, and a message box.
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Avatar, Ionicons } from '@/components/ui';
import { ME_ID, MEMBERS, member, type Poll } from '@/data/sample';
import { useTrip } from '@/state/TripStore';
import { useColors } from '@/theme';

const REACTS = ['👍', '❤️', '😂', '🎉'];

function PollCard({ poll }: { poll: Poll }) {
  const c = useColors();
  const { vote } = useTrip();
  const total = poll.options.reduce((a, o) => a + o.voters.length, 0);
  return (
    <View style={{ borderWidth: 2, borderColor: c.gold, backgroundColor: c.goldSoft, borderRadius: 16, padding: 14, gap: 10 }}>
      <Text style={{ color: c.ink, fontWeight: '700', fontSize: 17 }}>📊 {poll.question}</Text>
      <Text style={{ color: c.muted }}>Poll by {member(poll.by)?.name} · closes {poll.closes}</Text>
      {poll.options.map((o, i) => {
        const mine = o.voters.includes(ME_ID);
        const pct = total ? o.voters.length / total : 0;
        return (
          <Pressable
            key={o.name}
            onPress={() => vote(poll.id, i)}
            accessibilityRole="button"
            accessibilityState={{ selected: mine }}
            style={{ backgroundColor: c.surface, borderRadius: 12, borderWidth: mine ? 2 : 1, borderColor: mine ? c.accent : c.line, padding: 10, gap: 6 }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: c.ink, fontWeight: '700', flex: 1 }}>{o.name}</Text>
              <Text style={{ color: c.ink, fontWeight: '700' }}>{o.voters.length}</Text>
            </View>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: c.line, overflow: 'hidden' }}>
              <View style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: c.accent }} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function Chat() {
  const c = useColors();
  const { chat, polls, sendMessage, react } = useTrip();
  const [text, setText] = useState('');
  const [reactingTo, setReactingTo] = useState<number | null>(null);

  const send = () => {
    if (!text.trim()) return;
    sendMessage(text.trim());
    setText('');
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        <Text style={{ color: c.muted, textAlign: 'center' }}>Lisbon trip · {MEMBERS.length} people</Text>
        {chat.map((m, i) => {
          if (m.kind === 'system')
            return (
              <Text key={i} style={{ alignSelf: 'center', color: c.muted, fontWeight: '700', borderWidth: 2, borderStyle: 'dashed', borderColor: c.line, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6, textAlign: 'center' }}>
                {m.text}
              </Text>
            );
          if (m.kind === 'poll') {
            const p = polls.find((x) => x.id === m.pollId);
            return p ? <PollCard key={i} poll={p} /> : null;
          }
          const mine = m.from === ME_ID;
          return (
            <View key={i} style={{ flexDirection: mine ? 'row-reverse' : 'row', gap: 8, alignItems: 'flex-end', maxWidth: '90%', alignSelf: mine ? 'flex-end' : 'flex-start' }}>
              {!mine && <Avatar id={m.from} size={34} />}
              <View style={{ gap: 4, flexShrink: 1 }}>
                <Pressable
                  onLongPress={() => setReactingTo(reactingTo === i ? null : i)}
                  accessibilityHint="Long press to react"
                  style={{
                    backgroundColor: mine ? c.accentSoft : c.surface,
                    borderColor: mine ? c.accent : c.line,
                    borderWidth: 1,
                    borderRadius: 16,
                    padding: 10,
                  }}
                >
                  {!mine && <Text style={{ color: c.ink, fontWeight: '700' }}>{member(m.from)?.name}</Text>}
                  <Text style={{ color: c.ink, fontSize: 16 }}>{m.text}</Text>
                  <Text style={{ color: c.muted, fontSize: 12 }}>{m.time}</Text>
                </Pressable>
                {m.reactions && (
                  <View style={{ flexDirection: 'row', gap: 4 }}>
                    {Object.entries(m.reactions).map(([e, n]) => (
                      <Text key={e} style={{ borderWidth: 1, borderColor: c.line, borderRadius: 999, paddingHorizontal: 8, color: c.ink }}>{e} {n}</Text>
                    ))}
                  </View>
                )}
                {reactingTo === i && (
                  <View style={{ flexDirection: 'row', gap: 4, backgroundColor: c.surface, borderRadius: 999, borderWidth: 1, borderColor: c.line, padding: 4, alignSelf: 'flex-start' }}>
                    {REACTS.map((e) => (
                      <Pressable key={e} onPress={() => { react(i, e); setReactingTo(null); }} style={{ padding: 6 }}>
                        <Text style={{ fontSize: 22 }}>{e}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: c.line, backgroundColor: c.surface }}>
        <TextInput
          value={text}
          onChangeText={setText}
          onSubmitEditing={send}
          placeholder="Message the team"
          placeholderTextColor={c.muted}
          returnKeyType="send"
          style={{ flex: 1, minHeight: 46, borderWidth: 1, borderColor: c.muted, borderRadius: 12, paddingHorizontal: 12, fontSize: 16, color: c.ink }}
        />
        <Pressable
          onPress={send}
          accessibilityLabel="Send"
          style={{ width: 46, height: 46, borderRadius: 12, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="send" size={20} color={c.onAccent} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
