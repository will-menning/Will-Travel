// Find flights: real fares from Google Flights for you and the whole group,
// with plain advice on whether to book now, and price watching.
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Text } from '@/components/Text';
import { FlightCard, PriceHistory } from '@/components/FlightCard';
import { Avatar, Body, Button, Card, Eyebrow, Field, H2, Notice, Row, Screen } from '@/components/ui';
import {
  airportFor,
  clock,
  flightsLive,
  hoursAndMinutes,
  stopsLabel,
  highlights,
  money,
  priceAdvice,
  searchFlights,
  type FlightResults,
  type FlightSearch,
} from '@/lib/flights';
import { recordPrice, toggleWatch, useWatches, watchId } from '@/lib/flightWatches';
import { useTrip } from '@/state/TripStore';
import { datesLabel } from '@/lib/dates';
import { radius, useColors } from '@/theme';

type GroupRow = { id: string; airport?: string; price?: number; error?: string };

export default function Flights() {
  const c = useColors();
  const { sendMessage, addOption, trip, me, members } = useTrip();
  const watches = useWatches(trip?.id);
  const [tab, setTab] = useState<'mine' | 'group'>('mine');
  const [from, setFrom] = useState(airportFor(me?.city) ?? '');
  const [to, setTo] = useState(airportFor(trip?.destination.split(',')[0].trim()) ?? '');
  const [depart, setDepart] = useState(trip?.startDate ?? '');
  const [ret, setRet] = useState(trip?.endDate ?? '');
  const [added, setAdded] = useState<string | null>(null);
  const [results, setResults] = useState<FlightResults | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shared, setShared] = useState<string | null>(null);
  const [group, setGroup] = useState<GroupRow[] | null>(null);
  const [groupBusy, setGroupBusy] = useState(false);

  const searchFor = (origin: string): FlightSearch => ({
    from: origin.trim().toUpperCase(),
    to: to.trim().toUpperCase(),
    depart: depart.trim(),
    return: ret.trim() || undefined,
  });
  const ready = to.trim().length === 3 && /^\d{4}-\d{2}-\d{2}$/.test(depart.trim());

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
    const rows: GroupRow[] = members.map((m) => ({ id: m.id, airport: airportFor(m.city) }));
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
        <Eyebrow>Flights{trip ? ` to ${trip.destination}` : ''}</Eyebrow>
        <H2>{trip?.startDate && trip.endDate ? datesLabel(trip.startDate, trip.endDate) : 'Pick your dates'}</H2>
        {!flightsLive && (
          <Notice>These are sample prices for now. Live Google Flights prices are coming soon.</Notice>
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
            <Field
              label="Flying from"
              value={from}
              onChangeText={setFrom}
              autoCapitalize="characters"
              maxLength={3}
              placeholder="Airport code, like BOS"
              accessibilityLabel="Airport you fly from"
            />
            <Field
              label="Flying to"
              value={to}
              onChangeText={setTo}
              autoCapitalize="characters"
              maxLength={3}
              placeholder="Airport code, like LIS"
              accessibilityLabel="Airport you fly to"
            />
            {(!trip?.startDate || !trip.endDate) && (
              <>
                <Body bold>Leave and come back (year-month-day)</Body>
                <Row style={{ gap: 8 }}>
                  {[[depart, setDepart, 'Leave'], [ret, setRet, 'Return']].map(([v, set, label]) => (
                    <View key={label as string} style={{ flex: 1 }}>
                      <Field
                        value={v as string}
                        onChangeText={set as (t: string) => void}
                        placeholder={label === 'Leave' ? '2027-05-11' : '2027-05-18'}
                        accessibilityLabel={`${label} date`}
                      />
                    </View>
                  ))}
                </Row>
              </>
            )}
            <Button label={busy ? 'Searching…' : 'Find flights'} icon="search" onPress={runSearch} disabled={busy || from.trim().length !== 3 || !ready} />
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
                  onPress={() => toggleWatch(results.search, results.insights.lowest ?? 0, trip?.id)}
                />
              </Card>

              <H2>Top picks</H2>
              {highlights(results.options).map(({ option, tags }) => (
                <FlightCard
                  key={option.id}
                  option={option}
                  tags={tags}
                  action={
                    <View style={{ gap: 8 }}>
                    <Button
                      icon="checkbox-outline"
                      label={added === option.id ? 'Added to the vote' : 'Add to the group vote'}
                      disabled={added === option.id}
                      onPress={async () => {
                        const l = option.legs;
                        const first = l[0];
                        const last = l[l.length - 1];
                        await addOption('flight', {
                          title: `${[...new Set(l.map((x) => x.airline))].join(' + ')}, ${results.search.from} to ${results.search.to}, ${stopsLabel(option).toLowerCase()}`,
                          price: option.price,
                          details: {
                            note: `${first.from.code} ${clock(first.from.time)} → ${last.to.code} ${clock(last.to.time)} · ${hoursAndMinutes(option.totalMinutes)}\nFlights ${l.map((x) => x.flightNumber).join(', ')}`,
                            warn: option.often_delayed ? 'Often delayed by 30+ minutes' : undefined,
                          },
                        });
                        setAdded(option.id);
                      }}
                    />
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
                    </View>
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
          {!ready && <Body muted>Set the destination airport and dates on the My flight tab first.</Body>}
          <Button label={groupBusy ? 'Checking…' : "Check everyone's prices"} icon="people" onPress={checkGroup} disabled={groupBusy || !ready} />
          {group && (
            <Card>
              {group.map((r) => {
                const m = members.find((x) => x.id === r.id)!;
                return (
                  <Row key={r.id} style={{ justifyContent: 'space-between' }}>
                    <Row style={{ flex: 1 }}>
                      <Avatar id={r.id} size={32} />
                      <View style={{ flex: 1 }}>
                        <Body bold>{m.name}</Body>
                        <Body muted>{m.city || 'No home city'}{r.airport ? ` (${r.airport})` : ''}</Body>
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
