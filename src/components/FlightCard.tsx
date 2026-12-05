// One flight option: price, times, stops and airline, with optional tags.
import { View } from 'react-native';
import { Text } from '@/components/Text';
import { Body, Chip, Row } from '@/components/ui';
import { clock, hoursAndMinutes, money, stopsLabel, type FlightOption } from '@/lib/flights';
import { radius, useColors } from '@/theme';

export function FlightCard({ option, tags = [], action }: { option: FlightOption; tags?: string[]; action?: React.ReactNode }) {
  const c = useColors();
  const first = option.legs[0];
  const last = option.legs[option.legs.length - 1];
  const airlines = [...new Set(option.legs.map((l) => l.airline))].join(' + ');
  return (
    <View style={{ backgroundColor: c.surface, borderColor: tags.length ? c.accent : c.line, borderWidth: tags.length ? 2 : 1, borderRadius: radius, padding: 16, gap: 6 }}>
      {tags.length > 0 && (
        <Row style={{ gap: 6, flexWrap: 'wrap' }}>
          {tags.map((t) => <Chip key={t} label={t} tone={t === 'Cheapest' ? 'ok' : 'gold'} />)}
        </Row>
      )}
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}><Body bold>{airlines}</Body></View>
        <Text style={{ color: c.ink, fontWeight: '700', fontSize: 22 }}>{money(option.price)}</Text>
      </Row>
      {first && last && (
        <Body>
          {first.from.code} {clock(first.from.time)} → {last.to.code} {clock(last.to.time)}
        </Body>
      )}
      <Body muted>
        {stopsLabel(option)} · {hoursAndMinutes(option.totalMinutes)} · {option.legs.map((l) => l.flightNumber).join(', ')}
      </Body>
      {option.often_delayed && <Text style={{ color: c.danger, fontWeight: '700' }}>Often delayed by 30+ minutes</Text>}
      {action}
    </View>
  );
}

/** Small bar chart of the price over recent weeks. */
export function PriceHistory({ history }: { history: [number, number][] }) {
  const c = useColors();
  if (history.length < 2) return null;
  const prices = history.map(([, p]) => p);
  const lo = Math.min(...prices);
  const hi = Math.max(...prices);
  const days = Math.round((history[history.length - 1][0] - history[0][0]) / 86400);
  return (
    <View style={{ gap: 4 }} accessibilityLabel={`Price over the last ${days} days, from ${money(lo)} to ${money(hi)}`}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 56, gap: 2 }}>
        {prices.map((p, i) => (
          <View
            key={i}
            style={{
              flex: 1,
              height: 8 + (hi === lo ? 24 : ((p - lo) / (hi - lo)) * 48),
              backgroundColor: i === prices.length - 1 ? c.accent : c.line,
              borderRadius: 2,
            }}
          />
        ))}
      </View>
      <Text style={{ color: c.muted, fontSize: 13 }}>
        Past {days + 1} days: {money(lo)} to {money(hi)}
      </Text>
    </View>
  );
}
