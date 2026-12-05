// Team chat with a dinner poll, emoji reactions, and a message box.
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { Avatar, Body, Button, Card, EmptyState, Field, H2, Ionicons, attempt } from '@/components/ui';
import { timeLabel } from '@/lib/dates';
import { useTrip, type Poll } from '@/state/TripStore';
import { font, useColors } from '@/theme';

const REACTS = ['👍', '❤️', '😂', '🎉'];

function PollCard({ poll }: { poll: Poll }) {
  const c = useColors();
  const { votePoll, myId, memberById } = useTrip();
  const total = poll.options.reduce((a, o) => a + o.voters.length, 0);
  return (
    <View style={{ borderWidth: 1, borderColor: c.gold, backgroundColor: c.goldSoft, borderRadius: 14, padding: 10, gap: 6, maxWidth: 420, width: '100%', alignSelf: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Ionicons name="stats-chart" size={14} color={c.gold} />
        <Text style={{ color: c.ink, fontWeight: '700', fontSize: 15, flex: 1 }} numberOfLines={2}>{poll.question}</Text>
      </View>
      <Text style={{ color: c.muted, fontSize: 12 }}>
        {memberById(poll.by)?.name ?? 'Someone'}{poll.closes ? ` · closes ${poll.closes}` : ''} · {total} {total === 1 ? 'vote' : 'votes'}
      </Text>
      {poll.options.map((o, i) => {
        const mine = o.voters.includes(myId);
        const pct = total ? o.voters.length / total : 0;
        return (
          <Pressable
            key={o.name}
            onPress={() => attempt(() => votePoll(poll.id, i), 'Couldn’t save your vote')}
            accessibilityRole="button"
            accessibilityState={{ selected: mine }}
            accessibilityLabel={`${o.name}, ${o.voters.length} ${o.voters.length === 1 ? 'vote' : 'votes'}`}
            style={{ backgroundColor: c.surface, borderRadius: 8, borderWidth: mine ? 2 : 1, borderColor: mine ? c.accent : c.line, overflow: 'hidden', minHeight: 36, justifyContent: 'center' }}
          >
            <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${pct * 100}%`, backgroundColor: c.accentSoft }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6 }}>
              {mine && <Ionicons name="checkmark-circle" size={15} color={c.accent} />}
              <Text style={{ color: c.ink, fontSize: 14, flex: 1 }} numberOfLines={1}>{o.name}</Text>
              <Text style={{ color: c.ink, fontWeight: '700', fontSize: 14 }}>{o.voters.length}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

function NewPoll({ onClose }: { onClose: () => void }) {
  const { createPoll } = useTrip();
  const [q, setQ] = useState('');
  const [opts, setOpts] = useState(['', '']);
  const [closes, setCloses] = useState('');
  const filled = opts.map((o) => o.trim()).filter(Boolean);
  return (
    <Card>
      <H2>New poll</H2>
      <Field label="Question" placeholder="e.g. Dinner on Friday?" value={q} onChangeText={setQ} />
      {opts.map((o, i) => (
        <Field key={i} label={`Choice ${i + 1}`} value={o} onChangeText={(v) => setOpts(opts.map((x, j) => (j === i ? v : x)))} />
      ))}
      {opts.length < 6 && <Button label="Add a choice" icon="add" ghost onPress={() => setOpts([...opts, ''])} />}
      <Field label="Closes (optional)" placeholder="e.g. Thursday, 8 PM" value={closes} onChangeText={setCloses} />
      <Button
        label="Post poll"
        disabled={!q.trim() || filled.length < 2}
        onPress={async () => {
          if (await attempt(() => createPoll(q.trim(), filled, closes.trim()), 'Couldn’t post the poll')) onClose();
        }}
      />
      <Button label="Cancel" ghost onPress={onClose} />
    </Card>
  );
}

export default function Chat() {
  const c = useColors();
  const { chat, polls, sendMessage, react, trip, members, myId, memberById } = useTrip();
  const [text, setText] = useState('');
  const [reactingTo, setReactingTo] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);
  const scroller = useRef<ScrollViewInstance>(null);

  if (!trip) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, padding: 16 }}>
        <EmptyState
          icon="chatbubbles"
          title="No group chat yet"
          body="Each trip has its own chat. Start or join a trip to talk with your group."
          action="Start or join a trip"
          onAction={() => router.push('/host')}
        />
      </View>
    );
  }

  const send = async () => {
    const t = text.trim();
    if (!t) return;
    setText('');
    if (!(await attempt(() => sendMessage(t), 'Message not sent'))) setText(t);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <ScrollView
        ref={scroller}
        contentContainerStyle={{ padding: 16, gap: 14 }}
        onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: false })}
      >
        <Text style={{ color: c.muted, textAlign: 'center' }}>{trip.destination} · {members.length} {members.length === 1 ? 'person' : 'people'}</Text>
        {chat.length === 0 && (
          <Body muted>No messages yet. Say hello to your group, or start a poll with the button at the bottom left.</Body>
        )}
        {chat.map((m) => {
          if (m.kind === 'system')
            return (
              <Text key={m.id} style={{ alignSelf: 'center', color: c.muted, fontWeight: '700', borderWidth: 2, borderStyle: 'dashed', borderColor: c.line, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6, textAlign: 'center' }}>
                {m.text}
              </Text>
            );
          if (m.kind === 'poll') {
            const p = polls.find((x) => x.id === m.pollId);
            return p ? <PollCard key={m.id} poll={p} /> : null;
          }
          const mine = m.from === myId;
          const reactions = Object.entries(m.reactions);
          return (
            <View key={m.id} style={{ flexDirection: mine ? 'row-reverse' : 'row', gap: 8, alignItems: 'flex-end', maxWidth: '90%', alignSelf: mine ? 'flex-end' : 'flex-start' }}>
              {!mine && <Avatar id={m.from} size={34} />}
              <View style={{ gap: 4, flexShrink: 1 }}>
                <Pressable
                  onPress={() => setReactingTo(reactingTo === m.id ? null : m.id)}
                  onLongPress={() => setReactingTo(reactingTo === m.id ? null : m.id)}
                  accessibilityHint="Tap to react"
                  style={{
                    backgroundColor: mine ? c.accentSoft : c.surface,
                    borderColor: mine ? c.accent : c.line,
                    borderWidth: 1,
                    borderRadius: 16,
                    padding: 10,
                  }}
                >
                  {!mine && <Text style={{ color: c.ink, fontWeight: '700' }}>{memberById(m.from)?.name ?? 'Someone'}</Text>}
                  <Text style={{ color: c.ink, fontSize: 16 }}>{m.text}</Text>
                  <Text style={{ color: c.muted, fontSize: 12 }}>{timeLabel(m.at)}</Text>
                </Pressable>
                {reactions.length > 0 && (
                  <View style={{ flexDirection: 'row', gap: 4 }}>
                    {reactions.map(([e, who]) => (
                      <Pressable
                        key={e}
                        onPress={() => attempt(() => react(m.id, e))}
                        accessibilityLabel={`${e} ${who.length}`}
                        style={{ borderWidth: 1, borderColor: who.includes(myId) ? c.accent : c.line, borderRadius: 999, paddingHorizontal: 8 }}
                      >
                        <Text style={{ color: c.ink }}>{e} {who.length}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
                {reactingTo === m.id && (
                  <View style={{ flexDirection: 'row', gap: 4, backgroundColor: c.surface, borderRadius: 999, borderWidth: 1, borderColor: c.line, padding: 4, alignSelf: 'flex-start' }}>
                    {REACTS.map((e) => (
                      <Pressable key={e} onPress={() => { attempt(() => react(m.id, e)); setReactingTo(null); }} style={{ padding: 6 }}>
                        <Text style={{ fontSize: 22 }}>{e}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            </View>
          );
        })}
        {polling && <NewPoll onClose={() => setPolling(false)} />}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: c.line, backgroundColor: c.surface }}>
        <Pressable
          onPress={() => setPolling(true)}
          accessibilityLabel="Start a poll"
          style={{ width: 46, height: 46, borderRadius: 12, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="stats-chart" size={20} color={c.ink} />
        </Pressable>
        <TextInput
          value={text}
          onChangeText={setText}
          onSubmitEditing={send}
          placeholder="Message the team"
          placeholderTextColor={c.muted}
          returnKeyType="send"
          style={{ flex: 1, minHeight: 46, borderWidth: 1, borderColor: c.muted, borderRadius: 12, paddingHorizontal: 12, fontSize: 16, fontFamily: font.regular, color: c.ink }}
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
