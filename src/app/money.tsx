// Shared bills: add what you paid for, see who owes whom, and pay back
// through Venmo, PayPal or Cash App. WayWil never holds the money.
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { Text } from '@/components/Text';
import { Avatar, Body, Button, Card, EmptyState, Eyebrow, Field, H2, Ionicons, Row, SampleBanner, Screen, attempt } from '@/components/ui';
import { timeLabel } from '@/lib/dates';
import { money, payLinks, settleUp } from '@/lib/money';
import { useTrip } from '@/state/TripStore';
import { useColors } from '@/theme';

export default function Money() {
  const c = useColors();
  const { trip, members, expenses, payments, myId, memberById, addExpense, removeExpense, recordPayment, isOrganizer } = useTrip();
  const [what, setWhat] = useState('');
  const [amount, setAmount] = useState('');

  if (!trip) {
    return (
      <Screen>
        <EmptyState
          icon="wallet"
          title="No shared bills yet"
          body="Shared bills belong to a trip. Start or join one, then add what you paid and WayWil works out who owes whom."
          action="Start or join a trip"
          onAction={() => router.push('/host')}
        />
      </Screen>
    );
  }

  const cur = trip.currency;
  const n = Math.max(1, members.length);
  const total = expenses.reduce((a, e) => a + e.amount, 0);
  const { balances, transfers } = settleUp(members.map((m) => m.id), expenses, payments);
  const amt = Number(amount.replace(',', '.'));
  const nameOf = (id: string) => (id === myId ? 'You' : memberById(id)?.name ?? 'Someone');

  const add = async () => {
    if (await attempt(() => addExpense(what.trim(), Math.round(amt * 100) / 100), 'Couldn’t add the bill')) {
      setWhat('');
      setAmount('');
    }
  };

  return (
    <Screen>
      <Card>
        <Eyebrow>Shared bills for {trip.destination}</Eyebrow>
        <Text style={{ color: c.ink, fontWeight: '700', fontSize: 30 }}>{money(total, cur, true)}</Text>
        <Body muted>Split evenly between {n} {n === 1 ? 'person' : 'people'}: {money(total / n, cur, true)} each.</Body>
      </Card>

      <Card>
        <H2>Settle up</H2>
        {transfers.length === 0 && <Body muted>Everyone is square.</Body>}
        {transfers.map((t) => {
          const to = memberById(t.to);
          const iPay = t.from === myId;
          const iGet = t.to === myId;
          const links = iPay && to ? payLinks(to, t.amount, cur, `WayWil: ${trip.destination}`) : [];
          return (
            <View key={`${t.from}-${t.to}`} style={{ gap: 8, paddingVertical: 8, borderTopWidth: 1, borderTopColor: c.line }}>
              <Row>
                <Avatar id={t.from} size={30} />
                <Ionicons name="arrow-forward" size={18} color={c.muted} />
                <Avatar id={t.to} size={30} />
                <View style={{ flex: 1 }}>
                  <Body bold>{nameOf(t.from)} {iPay ? 'owe' : 'owes'} {iGet ? 'you' : nameOf(t.to)}</Body>
                </View>
                <Body bold>{money(t.amount, cur, true)}</Body>
              </Row>
              {iPay && (
                <>
                  {links.length ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      {links.map((l) => (
                        <Pressable
                          key={l.app}
                          onPress={() => Linking.openURL(l.url)}
                          accessibilityRole="link"
                          style={{ flexGrow: 1, minHeight: 46, borderRadius: 12, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 }}
                        >
                          <Text style={{ color: c.onAccent, fontWeight: '700' }}>Pay with {l.app}</Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : (
                    <Body muted>{to?.name ?? 'They'} hasn’t added Venmo, PayPal or Cash App{cur !== 'USD' ? ' (Venmo and Cash App only work in US dollars)' : ''}. Pay them another way, then tap below.</Body>
                  )}
                  <Button label="I’ve paid this" icon="checkmark" ghost onPress={() => attempt(() => recordPayment(myId, t.to, t.amount, links[0]?.app ?? 'other'))} />
                </>
              )}
              {iGet && (
                <Button label="Mark as received" icon="checkmark" ghost onPress={() => attempt(() => recordPayment(t.from, myId, t.amount, 'other'))} />
              )}
            </View>
          );
        })}
        <Body muted>Get paid back faster: add your Venmo, PayPal or Cash App in your profile.</Body>
        <Button label="Edit how I get paid" icon="person-circle" ghost onPress={() => router.push('/profile')} />
      </Card>

      <Card>
        <H2>Add a bill you paid</H2>
        <Field label="What was it?" placeholder="e.g. Dinner at Taberna" value={what} onChangeText={setWhat} />
        <Field label={`Amount (${cur})`} placeholder="0.00" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
        <Button label="Add bill" icon="add" disabled={!what.trim() || !(amt > 0)} onPress={add} />
      </Card>

      <Card>
        <H2>All bills</H2>
        {expenses.length === 0 && <Body muted>No bills yet.</Body>}
        {expenses.map((e) => (
          <Row key={e.id} style={{ justifyContent: 'space-between' }}>
            <Row style={{ flex: 1 }}>
              <Avatar id={e.paidBy} size={30} />
              <View style={{ flex: 1 }}>
                <Body bold>{e.what}</Body>
                <Body muted>Paid by {nameOf(e.paidBy)} · {timeLabel(e.at)}</Body>
              </View>
            </Row>
            <Body bold>{money(e.amount, cur, true)}</Body>
            {(e.paidBy === myId || isOrganizer) && (
              <Pressable accessibilityLabel={`Remove ${e.what}`} onPress={() => attempt(() => removeExpense(e.id))} hitSlop={8}>
                <Ionicons name="trash-outline" size={20} color={c.muted} />
              </Pressable>
            )}
          </Row>
        ))}
      </Card>

      {payments.length > 0 && (
        <Card>
          <H2>Paid back</H2>
          {payments.map((p) => (
            <Body key={p.id}>
              {nameOf(p.from)} paid {p.to === myId ? 'you' : nameOf(p.to)} {money(p.amount, cur, true)}
              {p.method !== 'other' ? ` with ${p.method}` : ''} · {timeLabel(p.at)}
            </Body>
          ))}
        </Card>
      )}

      <Card>
        <H2>Balances</H2>
        {members.map((m) => {
          const b = balances[m.id] ?? 0;
          return (
            <Row key={m.id} style={{ justifyContent: 'space-between' }}>
              <Row style={{ flex: 1 }}>
                <Avatar id={m.id} size={30} />
                <Body>{nameOf(m.id)}</Body>
              </Row>
              <Text style={{ color: b < -0.005 ? c.danger : b > 0.005 ? c.ok : c.muted, fontWeight: '700' }}>
                {b > 0.005 ? `gets back ${money(b, cur, true)}` : b < -0.005 ? `owes ${money(-b, cur, true)}` : 'square'}
              </Text>
            </Row>
          );
        })}
      </Card>

      <SampleBanner />
    </Screen>
  );
}
