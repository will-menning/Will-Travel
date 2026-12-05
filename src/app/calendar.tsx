// Group calendar: the trip's month, with the trip days marked and each day's events.
// It follows the trip's real dates, and you can flip to other months.
import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { Text } from '@/components/Text';
import { Body, Button, Card, EmptyState, Field, H2, Ionicons, ListItem, Row, Screen } from '@/components/ui';
import { eventLink, tripLink } from '@/lib/googleCalendar';
import { parseIcs } from '@/lib/ics';
import { CAL_EVENTS, type CalEvent } from '@/data/sample';
import { datesLabel } from '@/lib/dates';
import { removeDayPlan, saveDayPlan, timeOrder, useDayPlans, type DayPlan } from '@/state/dayPlans';
import { useTrip } from '@/state/TripStore';
import { useColors } from '@/theme';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n: number) => String(n).padStart(2, '0');
const isoOf = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;


// Start over on the trip's month whenever its dates change.
export default function Calendar() {
  const { trip } = useTrip();
  return <TripCalendar key={trip?.startDate ?? 'no-dates'} />;
}

function TripCalendar() {
  const c = useColors();
  const { trip, mode } = useTrip();
  const start = trip?.startDate ?? null;
  const end = trip?.endDate ?? start;

  const [y0, m0, d0] = start ? start.split('-').map(Number) : [new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate()];
  const [month, setMonth] = useState({ y: y0, m: m0 - 1 });
  const [day, setDay] = useState(start ?? isoOf(y0, m0 - 1, d0));
  const allPlans = useDayPlans();
  const [editing, setEditing] = useState<Draft | null>(null);

  if (!trip) {
    return (
      <Screen>
        <EmptyState
          icon="calendar"
          title="No trip yet"
          body="Start or join a trip, and its days and plans will show up here."
          action="Start or join a trip"
          onAction={() => router.push('/host')}
        />
      </Screen>
    );
  }

  // Sample events in the sample trip. A real trip shows its first and last day.
  const events: CalEvent[] =
    mode === 'demo'
      ? CAL_EVENTS
      : start
        ? [
            { date: start, time: 'First day', title: `Trip to ${trip.destination} begins`, where: trip.destination },
            ...(end && end !== start ? [{ date: end, time: 'Last day', title: 'Heading home', where: trip.destination }] : []),
          ]
        : [];

  const first = new Date(month.y, month.m, 1).getDay();
  const days = new Date(month.y, month.m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const inTrip = (iso: string) => !!start && !!end && iso >= start && iso <= end;
  const myPlans = allPlans.filter((p) => p.tripId === trip.id);
  type Item = { key: string; time: string; title: string; where: string; plan?: DayPlan };
  const dayItems: Item[] = [
    ...events.filter((e) => e.date === day).map((e) => ({ key: `e:${e.title}`, time: e.time, title: e.title, where: e.where ?? '' })),
    ...myPlans.filter((p) => p.date === day).map((p) => ({ key: p.id, time: p.time, title: p.title, where: p.where, plan: p })),
  ].sort((a, b) => timeOrder(a.time) - timeOrder(b.time));
  const hasSomething = (iso: string) => events.some((e) => e.date === iso) || myPlans.some((p) => p.date === iso);
  const pickDay = (iso: string) => {
    setDay(iso);
    setEditing(null);
  };
  const [, dm, dd] = day.split('-').map(Number);
  const flip = (by: number) => setMonth(({ y, m }) => ({ y: y + Math.floor((m + by) / 12), m: (m + by + 12) % 12 }));

  return (
    <Screen>
      {!start && (
        <EmptyState
          icon="calendar-outline"
          title="No dates yet"
          body="Once your group picks dates in the Plan tab, the trip days show up here."
          action="Pick dates"
          onAction={() => router.push('/plan')}
        />
      )}
      <Row style={{ justifyContent: 'space-between' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => flip(-1)} hitSlop={10} style={{ padding: 6 }}>
          <Ionicons name="chevron-back" size={22} color={c.ink} />
        </Pressable>
        <H2>{MONTHS[month.m]} {month.y}</H2>
        <Pressable accessibilityRole="button" accessibilityLabel="Next month" onPress={() => flip(1)} hitSlop={10} style={{ padding: 6 }}>
          <Ionicons name="chevron-forward" size={22} color={c.ink} />
        </Pressable>
      </Row>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <Text key={i} style={{ width: `${100 / 7}%`, textAlign: 'center', color: c.muted, fontWeight: '700' }}>{d}</Text>
        ))}
        {cells.map((d, i) => {
          const iso = d ? isoOf(month.y, month.m, d) : '';
          const picked = iso === day;
          return (
            <View key={i} style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 2 }}>
              {d && (
                <Pressable
                  onPress={() => pickDay(iso)}
                  accessibilityLabel={`${MONTHS[month.m]} ${d}`}
                  accessibilityState={{ selected: picked }}
                  style={{
                    flex: 1,
                    borderRadius: 10,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: inTrip(iso) ? c.accentSoft : 'transparent',
                    borderWidth: picked ? 3 : inTrip(iso) ? 1 : 0,
                    borderColor: picked ? c.gold : c.accent,
                  }}
                >
                  <Text style={{ color: c.ink, fontWeight: '700' }}>{d}</Text>
                  {hasSomething(iso) && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.gold }} />}
                </Pressable>
              )}
            </View>
          );
        })}
      </View>
      <Card>
        <H2>{MONTHS[dm - 1]} {dd}</H2>
        {dayItems.map((e) => (
          <ListItem
            key={e.key}
            icon={e.plan ? (e.plan.who === 'me' ? 'person' : 'people') : 'time'}
            title={e.time ? `${e.time} · ${e.title}` : e.title}
            subtitle={[e.where, e.plan ? (e.plan.who === 'me' ? 'Just me' : 'Everyone') : ''].filter(Boolean).join(' · ') || undefined}
            onPress={e.plan ? () => setEditing({ ...e.plan! }) : undefined}
            right={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Add ${e.title} to Google Calendar`}
                onPress={() => Linking.openURL(eventLink({ date: day, time: e.time, title: e.title, where: e.where }))}
                hitSlop={8}
                style={{ padding: 6 }}
              >
                <Ionicons name="add-circle-outline" size={24} color={c.accent} />
              </Pressable>
            }
          />
        ))}
        {dayItems.length === 0 && !editing && (
          <Body muted>{inTrip(day) ? 'Nothing planned for this day yet.' : 'Not a trip day, but you can still add a plan.'}</Body>
        )}
        {editing ? (
          <PlanForm
            draft={editing}
            onCancel={() => setEditing(null)}
            onSave={(d) => {
              saveDayPlan({ ...d, tripId: trip.id, date: day });
              setEditing(null);
            }}
            onDelete={editing.id ? () => { removeDayPlan(editing.id!); setEditing(null); } : undefined}
          />
        ) : (
          <Button label="Add a plan for this day" icon="add" ghost onPress={() => setEditing({ time: '', title: '', where: '', who: 'everyone' })} />
        )}
      </Card>
      {start && (
        <GoogleCard
          tripId={trip.id}
          destination={trip.destination}
          start={start}
          end={end ?? start}
          existing={myPlans}
          onImported={(firstDate) => {
            const [y, m] = firstDate.split('-').map(Number);
            setMonth({ y, m: m - 1 });
            pickDay(firstDate);
          }}
        />
      )}
    </Screen>
  );
}

type Draft = { id?: string; time: string; title: string; where: string; who: DayPlan['who'] };

const QUICK_TIMES = [
  ['Morning', '9:00 AM'],
  ['Lunch', '12:30 PM'],
  ['Afternoon', '3:00 PM'],
  ['Evening', '7:00 PM'],
] as const;

function PlanForm({ draft, onSave, onCancel, onDelete }: { draft: Draft; onSave: (d: Draft) => void; onCancel: () => void; onDelete?: () => void }) {
  const c = useColors();
  const [d, setD] = useState(draft);
  const set = <K extends keyof Draft>(k: K) => (v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const choice = (on: boolean) => ({
    flexGrow: 1, minHeight: 40, paddingHorizontal: 12, borderRadius: 10, alignItems: 'center' as const, justifyContent: 'center' as const,
    borderWidth: 1, borderColor: on ? c.accent : c.line, backgroundColor: on ? c.accent : c.surface,
  });
  return (
    <View style={{ gap: 10, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 12 }}>
      <Text style={{ color: c.ink, fontWeight: '700', fontSize: 17 }}>{d.id ? 'Edit plan' : 'New plan'}</Text>
      <Field label="What" placeholder="e.g. Walking tour of Alfama" value={d.title} onChangeText={set('title')} autoFocus={!d.id} />
      <Text style={{ color: c.ink, fontWeight: '700', fontSize: 15 }}>When</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {QUICK_TIMES.map(([label, time]) => (
          <Pressable key={label} accessibilityRole="radio" accessibilityState={{ selected: d.time === time }} onPress={() => set('time')(d.time === time ? '' : time)} style={choice(d.time === time)}>
            <Text style={{ color: d.time === time ? c.onAccent : c.ink, fontSize: 14 }}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <Field placeholder="Or type a time, like 7:30 PM (optional)" value={d.time} onChangeText={set('time')} accessibilityLabel="Time" />
      <Field label="Where (optional)" placeholder="Place or address" value={d.where} onChangeText={set('where')} />
      <Text style={{ color: c.ink, fontWeight: '700', fontSize: 15 }}>Who it’s for</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['everyone', 'me'] as const).map((w) => (
          <Pressable key={w} accessibilityRole="radio" accessibilityState={{ selected: d.who === w }} onPress={() => set('who')(w)} style={choice(d.who === w)}>
            <Text style={{ color: d.who === w ? c.onAccent : c.ink, fontSize: 14 }}>{w === 'me' ? 'Just me' : 'Everyone'}</Text>
          </Pressable>
        ))}
      </View>
      <Button label={d.id ? 'Save changes' : 'Add plan'} disabled={!d.title.trim()} onPress={() => onSave(d)} />
      <Button label="Cancel" ghost onPress={onCancel} />
      {onDelete && (
        <Pressable accessibilityRole="button" onPress={onDelete} style={{ alignSelf: 'center', padding: 8 }}>
          <Text style={{ color: c.danger, fontWeight: '700' }}>Delete this plan</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Bring Google Calendar events for the trip days in, or send the trip out to Google Calendar. */
function GoogleCard({ tripId, destination, start, end, existing, onImported }: {
  tripId: string; destination: string; start: string; end: string; existing: DayPlan[]; onImported: (firstDate: string) => void;
}) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const range = datesLabel(start, end);

  const bringIn = (ics: string) => {
    const events = parseIcs(ics);
    if (!events.length) return setNote({ ok: false, text: 'That doesn’t look like a calendar file. Check it and try again.' });
    const inTrip = events.filter((e) => e.date >= start && e.date <= end);
    const fresh = inTrip.filter((e) => !existing.some((p) => p.date === e.date && p.title === e.title && p.time === e.time));
    fresh.forEach((e) => saveDayPlan({ tripId, date: e.date, time: e.time, title: e.title, where: e.where, who: 'me' }));
    if (!inTrip.length) return setNote({ ok: false, text: `Your calendar has nothing on the trip days (${range}).` });
    if (!fresh.length) return setNote({ ok: true, text: 'Those events are already on your calendar here.' });
    setNote({ ok: true, text: `Added ${fresh.length} ${fresh.length === 1 ? 'plan' : 'plans'} from your calendar. They show as Just me, and you can tap one to change it.` });
    setOpen(false);
    onImported(fresh.map((e) => e.date).sort()[0]);
  };

  const pickFile = async () => {
    setNote(null);
    const res = await DocumentPicker.getDocumentAsync({ type: ['text/calendar', 'application/octet-stream', '*/*'], copyToCacheDirectory: true });
    if (res.canceled || !res.assets?.[0]) return;
    try {
      setBusy(true);
      bringIn(await (await fetch(res.assets[0].uri)).text());
    } catch {
      setNote({ ok: false, text: 'Couldn’t read that file. Make sure it ends in .ics.' });
    } finally {
      setBusy(false);
    }
  };

  const fromLink = async () => {
    setNote(null);
    const url = link.trim().replace(/^webcal:/i, 'https:');
    try {
      setBusy(true);
      const r = await fetch(url);
      if (!r.ok) throw new Error();
      bringIn(await r.text());
    } catch {
      setNote({ ok: false, text: 'Couldn’t open that address. Check you copied the secret address in iCal format, or use the file instead.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <H2>Google Calendar</H2>
      <Body muted>Bring in plans you already have in Google Calendar for the trip days ({range}), or put the trip into Google Calendar.</Body>
      {open ? (
        <View style={{ gap: 10 }}>
          <Text style={{ color: c.ink, fontWeight: '700', fontSize: 16 }}>Option 1: Use a calendar file</Text>
          <Body muted>In Google Calendar on a computer, open Settings, then Import and export, then Export. Unzip what downloads and choose the .ics file.</Body>
          <Button label={busy ? 'Reading…' : 'Choose calendar file'} icon="document-outline" disabled={busy} onPress={pickFile} />
          <Text style={{ color: c.ink, fontWeight: '700', fontSize: 16, marginTop: 6 }}>Option 2: Paste your calendar’s address</Text>
          <Body muted>In Google Calendar settings, pick your calendar, scroll to Integrate calendar, and copy the Secret address in iCal format.</Body>
          <Field placeholder="https://calendar.google.com/calendar/ical/…" value={link} onChangeText={setLink} autoCapitalize="none" autoCorrect={false} accessibilityLabel="Calendar address" />
          <Button label="Import from address" icon="link-outline" ghost disabled={busy || !/^(https?|webcal):\/\//i.test(link.trim())} onPress={fromLink} />
          <Button label="Cancel" ghost onPress={() => { setOpen(false); setNote(null); }} />
        </View>
      ) : (
        <Button label="Import from Google Calendar" icon="download-outline" onPress={() => { setOpen(true); setNote(null); }} />
      )}
      {note && <Text style={{ color: note.ok ? c.ok : c.danger, fontWeight: '700' }}>{note.text}</Text>}
      <Button label="Add trip to Google Calendar" icon="logo-google" ghost onPress={() => Linking.openURL(tripLink(destination, start, end))} />
    </Card>
  );
}
