// Pick a trip's first and last day by tapping them on a small calendar.
// Tap a first day, then a last day. Tap again to start over.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/Text';
import { Ionicons } from '@/components/ui';
import { datesLabel } from '@/lib/dates';
import { useColors } from '@/theme';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n: number) => String(n).padStart(2, '0');
const isoOf = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const todayIso = () => {
  const t = new Date();
  return isoOf(t.getFullYear(), t.getMonth(), t.getDate());
};

type Props = {
  start: string;
  end: string;
  onChange: (start: string, end: string) => void;
};

export function DateRangePicker({ start, end, onChange }: Props) {
  const c = useColors();
  const base = start || todayIso();
  const [by, bm] = base.split('-').map(Number);
  const [month, setMonth] = useState({ y: by, m: bm - 1 });
  const today = todayIso();

  const first = new Date(month.y, month.m, 1).getDay();
  const days = new Date(month.y, month.m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const flip = (step: number) => setMonth(({ y, m }) => ({ y: y + Math.floor((m + step) / 12), m: (m + step + 12) % 12 }));

  const tap = (iso: string) => {
    if (!start || end) onChange(iso, '');
    else if (iso < start) onChange(iso, '');
    else if (iso === start) onChange('', '');
    else onChange(start, iso);
  };

  const hint = !start ? 'Tap the first day' : !end ? 'Now tap the last day' : datesLabel(start, end);

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => flip(-1)} hitSlop={10} style={{ padding: 6 }}>
          <Ionicons name="chevron-back" size={20} color={c.ink} />
        </Pressable>
        <Text style={{ color: c.ink, fontWeight: '700', fontSize: 16 }}>{MONTHS[month.m]} {month.y}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Next month" onPress={() => flip(1)} hitSlop={10} style={{ padding: 6 }}>
          <Ionicons name="chevron-forward" size={20} color={c.ink} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <Text key={i} style={{ width: `${100 / 7}%`, textAlign: 'center', color: c.muted, fontSize: 12, paddingBottom: 4 }}>{d}</Text>
        ))}
        {cells.map((d, i) => {
          const iso = d ? isoOf(month.y, month.m, d) : '';
          const past = !!d && iso < today;
          const edge = iso === start || iso === end;
          const inside = !!start && !!end && iso > start && iso < end;
          return (
            <View key={i} style={{ width: `${100 / 7}%`, height: 40, padding: 2 }}>
              {d ? (
                <Pressable
                  disabled={past}
                  onPress={() => tap(iso)}
                  accessibilityRole="button"
                  accessibilityLabel={`${MONTHS[month.m]} ${d}`}
                  accessibilityState={{ selected: edge || inside, disabled: past }}
                  style={{
                    flex: 1,
                    borderRadius: 8,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: edge ? c.accent : inside ? c.accentSoft : 'transparent',
                  }}
                >
                  <Text style={{ color: edge ? c.onAccent : past ? c.line : c.ink, fontWeight: edge ? '700' : '400', fontSize: 14 }}>{d}</Text>
                </Pressable>
              ) : null}
            </View>
          );
        })}
      </View>
      <Text style={{ color: start && end ? c.ink : c.muted, fontWeight: start && end ? '700' : '400', textAlign: 'center' }}>{hint}</Text>
    </View>
  );
}
