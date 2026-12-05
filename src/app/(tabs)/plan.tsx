// Trip plan: the four steps in order. Dates, flights, lodging, costs.
// Anyone can suggest options and vote. Organizers confirm each step.
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/Text';
import { DateRangePicker } from '@/components/DateRangePicker';
import { Avatar, Body, Button, Card, Chip, ConfirmDialog, EmptyState, Eyebrow, Field, H2, Ionicons, Row, SampleBanner, Screen, attempt } from '@/components/ui';
import { datesLabel, isIsoDate, nightsBetween } from '@/lib/dates';
import { money, settleUp } from '@/lib/money';
import { STEP_KINDS, STEP_NAMES, useTrip, type OptionKind, type PlanOption } from '@/state/TripStore';
import { radius, useColors } from '@/theme';

function Option({ selected, onPress, children }: { selected: boolean; onPress: () => void; children: React.ReactNode }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{ backgroundColor: c.surface, borderRadius: radius, borderWidth: selected ? 3 : 1, borderColor: selected ? c.accent : c.line, padding: 16, gap: 6 }}
    >
      {children}
    </Pressable>
  );
}

const ADD_TEXT: Record<OptionKind, { button: string; title: string; titleHint: string; price?: string }> = {
  dates: { button: 'Suggest other dates', title: 'Dates', titleHint: '' },
  flight: { button: 'Add a flight option', title: 'Airline and route', titleHint: 'e.g. TAP, Boston to Lisbon nonstop', price: 'Price per person' },
  lodging: { button: 'Add a place to stay', title: 'Name of the place', titleHint: 'e.g. Casa do Rio Guesthouse', price: 'Price per night (per room)' },
};

function AddOption({ kind, currency }: { kind: OptionKind; currency: string }) {
  const { addOption } = useTrip();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [price, setPrice] = useState('');
  const [rooms, setRooms] = useState('');
  const [note, setNote] = useState('');
  const t = ADD_TEXT[kind];

  if (!open) return <Button label={t.button} icon="add" ghost onPress={() => setOpen(true)} />;

  const datesOk = kind !== 'dates' || (isIsoDate(start) && isIsoDate(end) && end > start);
  const ok = (kind === 'dates' ? datesOk : !!title.trim()) && (!price || !Number.isNaN(Number(price)));

  const save = async () => {
    const done = await attempt(() =>
      addOption(kind, {
        title: kind === 'dates' ? datesLabel(start, end) : title,
        price: price ? Number(price) : null,
        details: {
          ...(note.trim() ? { note: note.trim() } : {}),
          ...(kind === 'dates' ? { start, end } : {}),
          ...(kind === 'lodging' && rooms ? { rooms: Number(rooms) } : {}),
        },
      }),
    );
    if (done) {
      setOpen(false);
      setTitle(''); setStart(''); setEnd(''); setPrice(''); setRooms(''); setNote('');
    }
  };

  return (
    <Card>
      <H2>{t.button}</H2>
      {kind === 'dates' ? (
        <>
          <DateRangePicker start={start} end={end} onChange={(a, b) => { setStart(a); setEnd(b); }} />
        </>
      ) : (
        <Field label={t.title} placeholder={t.titleHint} value={title} onChangeText={setTitle} />
      )}
      {t.price && <Field label={`${t.price} (${currency})`} placeholder="0" value={price} onChangeText={setPrice} keyboardType="decimal-pad" />}
      {kind === 'lodging' && <Field label="Rooms we'd need" placeholder="e.g. 4" value={rooms} onChangeText={(v) => setRooms(v.replace(/\D/g, ''))} keyboardType="number-pad" />}
      <Field label="Notes (optional)" placeholder="Times, stops, step-free access, link…" value={note} onChangeText={setNote} multiline />
      <Button label="Add" disabled={!ok} onPress={save} />
      <Button label="Cancel" ghost onPress={() => setOpen(false)} />
    </Card>
  );
}

function OptionList({ kind, step }: { kind: OptionKind; step: number }) {
  const c = useColors();
  const { options, trip, myId, vote, confirmStep, isOrganizer, members, steps } = useTrip();
  const list = options.filter((o) => o.kind === kind);
  const chosenId = trip?.chosen[kind === 'flight' ? 'flight' : kind];
  const mine = list.find((o) => o.votes.includes(myId))?.id ?? null;
  const people = members.length;
  const cur = trip?.currency ?? 'USD';
  const confirmed = steps[step] === 'done';

  const intro =
    kind === 'dates' ? 'Tap the dates that work for you. The organizer locks in the week that works for the most people.'
    : kind === 'flight' ? 'Tap a flight to vote for it. The organizer books once everyone agrees.'
    : 'Places that fit the whole group. Tap one to vote.';

  const body = (o: PlanOption) => (
    <>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}><Body bold>{o.title}</Body></View>
        {o.price != null && (
          <Text style={{ color: c.ink, fontWeight: '700', fontSize: 20 }}>
            {money(o.price, cur)}{kind === 'lodging' ? '/night' : ''}
          </Text>
        )}
      </Row>
      {o.details.note?.split('\n').map((n) => <Body key={n} muted>{n}</Body>)}
      {o.details.rooms ? <Body muted>{o.details.rooms} rooms</Body> : null}
      {o.details.warn ? <Text style={{ color: c.danger, fontWeight: '700' }}>{o.details.warn}</Text> : null}
      <Row style={{ flexWrap: 'wrap', gap: 6 }}>
        {chosenId === o.id && <Chip label="Confirmed" tone="gold" />}
        <Chip label={kind === 'dates' ? `${o.votes.length} of ${people} can go` : `${o.votes.length} ${o.votes.length === 1 ? 'vote' : 'votes'}`} tone="ok" />
      </Row>
    </>
  );

  return (
    <View style={{ gap: 12 }}>
      <Body muted>{intro}</Body>
      {list.length === 0 && <Body muted>No options yet. Add the first one below.</Body>}
      {list.map((o) => (
        <Option key={o.id} selected={mine === o.id} onPress={() => attempt(() => vote(kind, o.id), 'Couldn’t save your vote')}>
          {body(o)}
        </Option>
      ))}
      {kind === 'flight' && (
        <Button ghost icon="search" label="Find real flights and prices" onPress={() => router.push('/flights')} />
      )}
      <AddOption kind={kind} currency={cur} />
      {isOrganizer ? (
        <>
          <Button
            label={confirmed ? `Change to my pick` : `Confirm ${STEP_NAMES[step].toLowerCase()}`}
            disabled={!mine || mine === chosenId}
            onPress={() => attempt(() => confirmStep(step, mine), 'Couldn’t confirm')}
          />
          {!mine && list.length > 0 && (
            <Body muted>Tap the {kind === 'dates' ? 'dates' : kind === 'flight' ? 'flight' : 'place'} you want above, then confirm.</Body>
          )}
        </>
      ) : (
        <Body muted>{confirmed ? 'The organizer has confirmed this step.' : 'The organizer will confirm once the group has voted.'}</Body>
      )}
      {isOrganizer && !confirmed && <Body muted>Confirming locks in the option you picked above and moves the group to the next step.</Body>}
    </View>
  );
}

function DeleteTrip() {
  const { trip, deleteTrip, isMainOrganizer, members } = useTrip();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!trip || !isMainOrganizer) return null;
  const others = members.length - 1;
  return (
    <Card>
      <H2>Delete this trip</H2>
      <Body muted>Removes the trip for everyone, including the plan, votes, chat and shared bills. This can’t be undone.</Body>
      <Button label="Delete trip" icon="trash" ghost onPress={() => setAsking(true)} />
      <ConfirmDialog
        visible={asking}
        title={`Delete ${trip.destination}?`}
        message={`This permanently deletes the trip${others > 0 ? ` for you and ${others} ${others === 1 ? 'other person' : 'other people'}` : ''}: the plan, votes, chat, polls and shared bills. It can’t be undone.`}
        typeToConfirm="delete"
        confirmLabel="Yes, delete this trip"
        busy={busy}
        onCancel={() => setAsking(false)}
        onConfirm={async () => {
          setBusy(true);
          const ok = await attempt(() => deleteTrip(trip.id), 'Couldn’t delete the trip');
          setBusy(false);
          if (ok) {
            setAsking(false);
            router.replace('/');
          }
        }}
      />
    </Card>
  );
}

export default function Plan() {
  const c = useColors();
  const { trip, steps, options, members, expenses, payments, confirmStep, isOrganizer, myId } = useTrip();
  const firstOpen = steps.findIndex((s) => s === 'current');
  const [view, setView] = useState(firstOpen === -1 ? 3 : firstOpen);
  useEffect(() => {
    if (steps[view] === 'locked') setView(firstOpen === -1 ? 3 : firstOpen);
  }, [steps, view, firstOpen]);
  // When a step gets confirmed, move everyone on to the next one.
  const stepNum = trip?.step ?? 0;
  const prevStep = useRef(stepNum);
  useEffect(() => {
    if (stepNum > prevStep.current) setView(Math.min(stepNum, 3));
    prevStep.current = stepNum;
  }, [stepNum]);

  if (!trip) {
    return (
      <Screen>
        <EmptyState
          icon="list"
          title="No trip yet"
          body="Start a trip or join one with a code from a friend. Then your group picks dates, flights, a place to stay and costs here, one step at a time."
          action="Start or join a trip"
          onAction={() => router.push('/host')}
        />
      </Screen>
    );
  }

  const cur = trip.currency;
  const people = Math.max(1, members.length);
  const flight = options.find((o) => o.id === trip.chosen.flight);
  const stay = options.find((o) => o.id === trip.chosen.lodging);
  const nights = nightsBetween(trip.startDate, trip.endDate) ?? 7;
  const lodgingEach = stay?.price ? (stay.price * nights * (stay.details.rooms ?? 1)) / people : 0;
  const sharedTotal = expenses.reduce((a, e) => a + e.amount, 0);
  const perPerson = (flight?.price ?? 0) + lodgingEach + sharedTotal / people;
  const { transfers } = settleUp(members.map((m) => m.id), expenses, payments);
  const iOwe = transfers.filter((t) => t.from === myId).reduce((a, t) => a + t.amount, 0);
  const owedToMe = transfers.filter((t) => t.to === myId).reduce((a, t) => a + t.amount, 0);

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <Eyebrow>Trip plan</Eyebrow>
        <H2>{trip.destination}</H2>
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {STEP_NAMES.map((name, i) => {
          const s = steps[i];
          const active = view === i;
          return (
            <Pressable
              key={name}
              disabled={s === 'locked'}
              onPress={() => setView(i)}
              accessibilityLabel={`Step ${i + 1}, ${name}, ${s}`}
              style={{ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 10, borderRadius: 12, borderWidth: active ? 2 : 1, borderColor: active ? c.accent : c.line, backgroundColor: c.surface, opacity: s === 'locked' ? 0.5 : 1 }}
            >
              <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: s === 'done' ? c.ok : s === 'current' ? c.accent : 'transparent', borderWidth: 1, borderColor: c.line }}>
                {s === 'done' ? (
                  <Ionicons name="checkmark" size={20} color="#fff" />
                ) : (
                  <Text style={{ color: s === 'locked' ? c.ink : '#fff', fontWeight: '700' }}>{i + 1}</Text>
                )}
              </View>
              <Text style={{ color: c.ink, fontWeight: '700', fontSize: 13 }}>{name}</Text>
            </Pressable>
          );
        })}
      </View>

      {view < 3 && <OptionList key={view} kind={STEP_KINDS[view]} step={view} />}

      {view === 3 && (
        <View style={{ gap: 12 }}>
          <Card>
            <Eyebrow>Cost per person</Eyebrow>
            <Text style={{ color: c.ink, fontWeight: '700', fontSize: 32 }}>{money(perPerson, cur)}</Text>
            <Body muted>
              Flight {flight?.price != null ? money(flight.price, cur) : 'not picked'} · Lodging {stay ? `${money(lodgingEach, cur)} (${nights} nights)` : 'not picked'} · Shared bills {money(sharedTotal / people, cur)}
            </Body>
          </Card>
          <Card>
            <H2>Shared bills</H2>
            {expenses.slice(-3).map((e) => (
              <Row key={e.id} style={{ justifyContent: 'space-between' }}>
                <Row style={{ flex: 1 }}>
                  <Avatar id={e.paidBy} size={30} />
                  <Body bold>{e.what}</Body>
                </Row>
                <Body bold>{money(e.amount, cur, true)}</Body>
              </Row>
            ))}
            {expenses.length === 0 && <Body muted>No shared bills yet.</Body>}
            <Body>
              {iOwe > 0 ? `You owe ${money(iOwe, cur, true)} in total.` : owedToMe > 0 ? `You’re owed ${money(owedToMe, cur, true)}.` : 'You’re all square.'}
            </Body>
            <Button label="Add a bill or settle up" icon="wallet" onPress={() => router.push('/money')} />
          </Card>
          {isOrganizer ? (
            <Button label={steps[3] === 'done' ? 'Plan complete' : 'Mark plan complete'} icon={steps[3] === 'done' ? 'checkmark-circle' : undefined} onPress={() => attempt(() => confirmStep(3, null))} disabled={steps[3] === 'done'} />
          ) : null}
        </View>
      )}

      <DeleteTrip />

      <SampleBanner />
    </Screen>
  );
}
