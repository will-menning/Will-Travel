// Find flights: real fares from Google Flights for you and the whole group,
// with plain advice on whether to book now, and price watching.
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { FlightCard, PriceHistory } from '@/components/FlightCard';
import { Avatar, Body, Button, Card, Eyebrow, H2, Row, Screen } from '@/components/ui';
import { MEMBERS, ME_ID, TRIP } from '@/data/sample';
import {
  airportFor,
  flightsLive,
  highlights,
  money,
  priceAdvice,
  searchFlights,
  type FlightResults,
  type FlightSearch,
} from '@/lib/flights';
import { recordPrice, toggleWatch, useWatches, watchId } from '@/lib/flightWatches';
import { useTrip } from '@/state/TripStore';
import { radius, useColors } from '@/theme';

const DEST = 'LIS'; // Lisbon, the sample trip's destination.

type GroupRow = { id: string; airport?: string; price?: number; error?: string };

export default function Flights() {
  const c = useColors();
  const { sendMessage } = useTrip();
  const watches = useWatches();
  const me = MEMBERS.find((m) => m.id === ME_ID);
  const [tab, setTab] = useState<'mine' | 'group'>('mine');
  const [from, setFrom] = useState(airportFor(me?.city) ?? '');
  const [results, setResults] = useState<FlightResults | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shared, setShared] = useState<string | null>(null);
  const [group, setGroup] = useState<GroupRow[] | null>(null);
  const [groupBusy, setGroupBusy] = useState(false);

  const searchFor = (origin: string): FlightSearch => ({
    from: origin.trim().toUpperCase(),
    to: DEST,
    depart: TRIP.startDate,
    return: TRIP.endDate,
  });

  async function runSearch() {
    setBusy(true);
    setError(null);
    setShared(null);
    try {
      const r = await searchFlights(searchFor(from));
      setResults(r);
      if (r.insights.lowest != null) recordPrice(r.search, r.insights.lowest);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function checkGroup() {
    setGroupBusy(true);
    const rows: GroupRow[] = MEMBERS.map((m) => ({ id: m.id, airport: airportFor(m.city) }));
    setGroup(rows);
    // One at a time keeps us well under the search service's limits.
    for (const row of rows) {
      if (!row.airport) continue;
      try {
        const r = await searchFlights(searchFor(row.airport));
        row.price = r.insights.lowest ?? undefined;
      } catch (e) {
        row.error = (e as Error).message;
      }
      setGroup([...rows]);
    }
    setGroupBusy(false);
  }

  const watching = results ? watches.some((w) => w.id === watchId(results.search)) : false;
  const advice = results ? priceAdvice(results.insights) : null;
  const groupTotal = group?.reduce((a, r) => a + (r.price ?? 0), 0) ?? 0;
  const groupPriced = group?.filter((r) => r.price != null).length ?? 0;

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <Eyebrow>Flights to {TRIP.destination}</Eyebrow>
        <H2>{TRIP.datesLabel}</H2>
        {!flightsLive && (
          <View style={{ borderLeftWidth: 5, borderLeftColor: c.gold, backgroundColor: c.goldSoft, padding: 10, borderRadius: 8 }}>
            <Text style={{ color: c.ink, fontSize: 14 }}>
              Sample prices. Real Google Flights prices appear once the flight search key is added.
            </Text>
          </View>
        )}
      </View>

      <Row style={{ gap: 8 }}>
        {(['mine', 'group'] as const).map((t) => (
          <Pressable
            key={t}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === t }}
            onPress={() => setTab(t)}
            style={{
              flex: 1,
              alignItems: 'center',
              paddingVertical: 12,
              borderRadius: 12,
              borderWidth: tab === t ? 2 : 1,
              borderColor: tab === t ? c.accent : c.line,
              backgroundColor: c.surface,
            }}
          >
            <Text style={{ color: c.ink, fontWeight: '700' }}>{t === 'mine' ? 'My flight' : 'Whole group'}</Text>
          </Pressable>
        ))}
      </Row>

      {tab === 'mine' && (
        <View style={{ gap: 14 }}>
          <Card>
            <Body bold>Flying from</Body>
            <TextInput
              value={from}
              onChangeText={setFrom}
              autoCapitalize="characters"
              maxLength={3}
              placeholder="Airport code, like BOS"
              placeholderTextColor={c.muted}
              accessibilityLabel="Airport you fly from"
              style={{ borderWidth: 1, borderColor: c.line, borderRadius: 12, padding: 12, fontSize: 18, color: c.ink, backgroundColor: c.bg }}
            />
            <Button label={busy ? 'Searching…' : 'Find flights'} icon="search" onPress={runSearch} disabled={busy || from.trim().length !== 3} />
          </Card>

          {busy && <ActivityIndicator color={c.accent} />}
          {error && <Text style={{ color: c.danger, fontWeight: '700' }}>{error}</Text>}

          {results && !busy && (
            <>
              <Card>
                <Eyebrow>Should we book now?</Eyebrow>
                {results.insights.lowest != null && (
                  <Text style={{ color: c.ink, fontWeight: '700', fontSize: 28 }}>From {money(results.insights.lowest)}</Text>
                )}
                {advice && <Body>{advice}</Body>}
                <PriceHistory history={results.insights.history} />
                <Button
                  ghost={watching}
                  icon={watching ? 'notifications' : 'notifications-outline'}
                  label={watching ? 'Watching this price' : 'Watch price, tell me if it drops'}
                  onPress={() => toggleWatch(results.search, results.insights.lowest ?? 0)}
                />
              </Card>

              <H2>Top picks</H2>
              {highlights(results.options).map(({ option, tags }) => (
                <FlightCard
                  key={option.id}
                  option={option}
                  tags={tags}
                  action={
                    <Button
                      ghost
                      icon="chatbubbles-outline"
                      label={shared === option.id ? 'Shared in chat' : 'Share with the group'}
                      disabled={shared === option.id}
                      onPress={() => {
                        const l = option.legs;
                        sendMessage(
                          `Found a flight: ${l.map((x) => x.flightNumber).join(', ')}, ${results.search.from} to ${results.search.to}, ${money(option.price)}. ${tags.join(', ')}.`,
                        );
                        setShared(option.id);
                      }}
                    />
                  }
                />
              ))}

              {results.options.length > 3 && (
                <>
                  <H2>All options</H2>
                  {[...results.options]
                    .sort((a, b) => a.price - b.price)
                    .map((o) => <FlightCard key={o.id} option={o} />)}
                </>
              )}
              {results.options.length === 0 && <Body muted>No flights found for these dates.</Body>}
            </>
          )}

          {watches.length > 0 && (
            <Card>
              <H2>Prices you're watching</H2>
              {watches.map((w) => {
                const diff = w.lastPrice - w.startPrice;
                return (
                  <Row key={w.id} style={{ justifyContent: 'space-between' }}>
                    <Body>{w.from} → {w.to}</Body>
                    <Body bold>
                      {money(w.lastPrice)}
                      {diff !== 0 ? ` (${diff < 0 ? 'down' : 'up'} ${money(Math.abs(diff))})` : ''}
                    </Body>
                  </Row>
                );
              })}
              <Body muted>We check watched prices every day and post in Updates when one drops.</Body>
            </Card>
          )}
        </View>
      )}

      {tab === 'group' && (
        <View style={{ gap: 14 }}>
          <Body muted>
            Everyone flies from a different city. Check the cheapest round trip for each person, based on the home city
            in their profile.
          </Body>
          <Button label={groupBusy ? 'Checking…' : "Check everyone's prices"} icon="people" onPress={checkGroup} disabled={groupBusy} />
          {group && (
            <Card>
              {group.map((r) => {
                const m = MEMBERS.find((x) => x.id === r.id)!;
                return (
                  <Row key={r.id} style={{ justifyContent: 'space-between' }}>
                    <Row style={{ flex: 1 }}>
                      <Avatar id={r.id} size={32} />
                      <View style={{ flex: 1 }}>
                        <Body bold>{m.name}</Body>
                        <Body muted>{m.city ?? 'No home city'}{r.airport ? ` (${r.airport})` : ''}</Body>
                      </View>
                    </Row>
                    <Text style={{ color: r.error ? c.danger : c.ink, fontWeight: '700', fontSize: 16 }}>
                      {r.price != null ? money(r.price) : r.error ? 'Error' : r.airport ? '…' : 'Add city'}
                    </Text>
                  </Row>
                );
              })}
              {groupPriced > 0 && (
                <View style={{ borderTopWidth: 1, borderTopColor: c.line, paddingTop: 10, borderRadius: radius }}>
                  <Body bold>Group total: {money(groupTotal)}</Body>
                  <Body muted>Average {money(groupTotal / groupPriced)} per person</Body>
                </View>
              )}
            </Card>
          )}
        </View>
      )}
    </Screen>
  );
}
