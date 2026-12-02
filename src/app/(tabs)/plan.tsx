// Trip plan: the four steps in order. Dates, flights, lodging, costs.
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Avatar, Body, Button, Card, Chip, Eyebrow, H2, Row, Screen } from '@/components/ui';
import { DATES, FLIGHTS, LODGING, MEMBERS, TRIP, member } from '@/data/sample';
import { STEP_NAMES, useTrip } from '@/state/TripStore';
import { radius, useColors } from '@/theme';

const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US');
const NIGHTS = 7;

function Option({ selected, onPress, children }: { selected: boolean; onPress: () => void; children: React.ReactNode }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        backgroundColor: c.surface,
        borderRadius: radius,
        borderWidth: selected ? 3 : 1,
        borderColor: selected ? c.accent : c.line,
        padding: 16,
        gap: 6,
      }}
    >
      {children}
    </Pressable>
  );
}

export default function Plan() {
  const c = useColors();
  const { steps, picks, pick, confirmStep, expenses } = useTrip();
  const firstOpen = steps.findIndex((s) => s === 'current');
  const [view, setView] = useState(firstOpen === -1 ? 3 : firstOpen);

  const flight = FLIGHTS.find((f) => f.id === picks.flight);
  const stay = LODGING.find((l) => l.id === picks.lodging);
  const people = MEMBERS.length;
  const sharedTotal = expenses.reduce((a, e) => a + e.amount, 0);
  const perPerson = (flight?.price ?? 0) + (stay ? (stay.night * NIGHTS * stay.rooms) / people : 0) + sharedTotal / people;

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <Eyebrow>Trip plan</Eyebrow>
        <H2>{TRIP.destination}</H2>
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
              style={{
                flex: 1,
                alignItems: 'center',
                gap: 6,
                paddingVertical: 10,
                borderRadius: 12,
                borderWidth: active ? 2 : 1,
                borderColor: active ? c.accent : c.line,
                backgroundColor: c.surface,
                opacity: s === 'locked' ? 0.5 : 1,
              }}
            >
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: s === 'done' ? c.ok : s === 'current' ? c.accent : 'transparent',
                  borderWidth: 1,
                  borderColor: c.line,
                }}
              >
                <Text style={{ color: s === 'locked' ? c.ink : '#fff', fontWeight: '700' }}>{s === 'done' ? '✓' : i + 1}</Text>
              </View>
              <Text style={{ color: c.ink, fontWeight: '700', fontSize: 13 }}>{name}</Text>
            </Pressable>
          );
        })}
      </View>

      {view === 0 && (
        <View style={{ gap: 12 }}>
          <Body muted>Pick the week that works for the most people.</Body>
          {DATES.map((d) => (
            <Option key={d.id} selected={picks.dates === d.id} onPress={() => pick('dates', d.id)}>
              <Body bold>{d.label}</Body>
              <Body muted>{d.yes} of {people} can go</Body>
            </Option>
          ))}
          <Button label="Confirm dates" onPress={() => { confirmStep(0); setView(1); }} disabled={!picks.dates} />
        </View>
      )}

      {view === 1 && (
        <View style={{ gap: 12 }}>
          <Body muted>Tap a flight to vote for it. The organizer books once everyone agrees.</Body>
          {FLIGHTS.map((f) => (
            <Option key={f.id} selected={picks.flight === f.id} onPress={() => pick('flight', f.id)}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Body bold>{f.airline}</Body>
                <Text style={{ color: c.ink, fontWeight: '700', fontSize: 20 }}>{money(f.price)}</Text>
              </Row>
              <Body>{f.route}</Body>
              <Body muted>{f.when} · {f.length}</Body>
              {f.notes.map((n) => <Body key={n} muted>• {n}</Body>)}
              {f.warn && <Text style={{ color: c.danger, fontWeight: '700' }}>{f.warn}</Text>}
              <Chip label={`${f.votes + (picks.flight === f.id ? 1 : 0)} votes`} tone="ok" />
            </Option>
          ))}
          <Button label="Confirm flight" onPress={() => { confirmStep(1); setView(2); }} disabled={!picks.flight} />
        </View>
      )}

      {view === 2 && (
        <View style={{ gap: 12 }}>
          <Body muted>Places that fit the whole group for {NIGHTS} nights.</Body>
          {LODGING.map((l) => (
            <Option key={l.id} selected={picks.lodging === l.id} onPress={() => pick('lodging', l.id)}>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}><Body bold>{l.name}</Body></View>
                <Text style={{ color: c.ink, fontWeight: '700', fontSize: 20 }}>{money(l.night)}/night</Text>
              </Row>
              <Text style={{ color: c.gold }}>★ {l.rating} · {l.reviews} reviews · {l.rooms} rooms</Text>
              {l.notes.map((n) => <Body key={n} muted>• {n}</Body>)}
              {l.warn && <Text style={{ color: c.danger, fontWeight: '700' }}>{l.warn}</Text>}
            </Option>
          ))}
          <Button label="Confirm lodging" onPress={() => { confirmStep(2); setView(3); }} disabled={!picks.lodging} />
        </View>
      )}

      {view === 3 && (
        <View style={{ gap: 12 }}>
          <Card>
            <Eyebrow>Cost per person</Eyebrow>
            <Text style={{ color: c.ink, fontWeight: '700', fontSize: 32 }}>{money(perPerson)}</Text>
            <Body muted>Flight {flight ? money(flight.price) : 'not picked'} · Lodging {stay ? money((stay.night * NIGHTS * stay.rooms) / people) : 'not picked'} · Shared {money(sharedTotal / people)}</Body>
          </Card>
          <Card>
            <H2>Shared bills</H2>
            {expenses.map((e, i) => (
              <Row key={i} style={{ justifyContent: 'space-between' }}>
                <Row style={{ flex: 1 }}>
                  <Avatar id={e.paidBy} size={30} />
                  <View style={{ flex: 1 }}>
                    <Body bold>{e.what}</Body>
                    <Body muted>Paid by {member(e.paidBy)?.name}</Body>
                  </View>
                </Row>
                <Body bold>€{e.amount}</Body>
              </Row>
            ))}
            <Body muted>Split {people} ways: €{(sharedTotal / people).toFixed(2)} each. Real payments with Stripe come later.</Body>
          </Card>
          <Button label="Mark plan complete" onPress={() => confirmStep(3)} disabled={steps[3] === 'done'} />
        </View>
      )}
    </Screen>
  );
}
