// Discover places: top-rated things to do, food and places to stay at the trip's destination,
// with Google ratings, a booking button, and quick ways to add a place to the plan.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/Text';
import { Body, Button, Card, EmptyState, Eyebrow, H2, Ionicons, Notice, Screen, attempt, type IconName } from '@/components/ui';
import { datesLabel } from '@/lib/dates';
import { CATEGORIES, bookingLink, findPlaces, mapsLink, score, type Place, type PlaceCategory } from '@/lib/places';
import { saveDayPlan } from '@/state/dayPlans';
import { useTrip } from '@/state/TripStore';
import { radius, useColors } from '@/theme';

export default function Places() {
  const c = useColors();
  const { trip, mode } = useTrip();
  const [cat, setCat] = useState<PlaceCategory>('todo');
  const [sort, setSort] = useState<'best' | 'rating' | 'reviews'>('best');
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [sample, setSample] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const destination = trip?.destination ?? '';

  useEffect(() => {
    if (!destination) return;
    let gone = false;
    findPlaces(destination, cat, mode === 'demo')
      .then((r) => {
        if (gone) return;
        setPlaces(r.places);
        setSample(r.sample);
        setError(null);
      })
      .catch((e) => !gone && setError((e as Error).message));
    return () => {
      gone = true;
    };
  }, [destination, cat, mode]);

  if (!trip) {
    return (
      <Screen>
        <EmptyState icon="compass" title="No trip yet" body="Start or join a trip, and WayWil will suggest the best places to see, eat and stay there." action="Start or join a trip" onAction={() => router.push('/host')} />
      </Screen>
    );
  }

  const category = CATEGORIES.find((x) => x.id === cat)!;
  const sorted = places
    ? [...places].sort((a, b) =>
        sort === 'rating' ? (b.rating ?? 0) - (a.rating ?? 0) : sort === 'reviews' ? b.reviews - a.reviews : score(b) - score(a),
      )
    : null;

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <Eyebrow>Recommended in {trip.destination}</Eyebrow>
        <H2>Top-rated places on Google</H2>
      </View>
      {sample && <Notice>These are sample places for now. Real Google places, ratings and booking links appear once Google search is turned on for WayWil.</Notice>}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -16 }}>
        <View style={{ width: 8 }} />
        {CATEGORIES.map((x) => {
          const on = x.id === cat;
          return (
            <Pressable
              key={x.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => {
                setPlaces(null);
                setCat(x.id);
              }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: on ? c.accent : c.surface, borderWidth: 1, borderColor: on ? c.accent : c.line }}
            >
              <Ionicons name={x.icon as IconName} size={16} color={on ? c.onAccent : c.ink} />
              <Text style={{ color: on ? c.onAccent : c.ink, fontWeight: '500', fontSize: 14 }}>{x.label}</Text>
            </Pressable>
          );
        })}
        <View style={{ width: 8 }} />
      </ScrollView>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ color: c.muted, fontSize: 14 }}>Sort by</Text>
        {(
          [
            ['best', 'Best overall'],
            ['rating', 'Highest rated'],
            ['reviews', 'Most reviews'],
          ] as const
        ).map(([id, label]) => (
          <Pressable key={id} accessibilityRole="radio" accessibilityState={{ selected: sort === id }} onPress={() => setSort(id)} style={{ paddingVertical: 4 }}>
            <Text style={{ color: sort === id ? c.accent : c.muted, fontWeight: sort === id ? '700' : '400', fontSize: 14, textDecorationLine: sort === id ? 'underline' : 'none' }}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {error && <Text style={{ color: c.danger, fontWeight: '700' }}>{error}</Text>}
      {!sorted && !error && <ActivityIndicator color={c.accent} style={{ marginTop: 20 }} />}
      {sorted?.length === 0 && <Body muted>Nothing found here yet. Try another kind of place.</Body>}
      {sorted?.map((p, i) => <PlaceCard key={p.id} place={p} rank={i + 1} category={cat} bookLabel={category.book} />)}
    </Screen>
  );
}

function Stars({ rating }: { rating: number }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row' }} accessibilityLabel={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Ionicons key={n} name={rating >= n - 0.25 ? 'star' : rating >= n - 0.75 ? 'star-half' : 'star-outline'} size={15} color={c.gold} />
      ))}
    </View>
  );
}

function PlaceCard({ place: p, rank, category, bookLabel }: { place: Place; rank: number; category: PlaceCategory; bookLabel: string }) {
  const c = useColors();
  const { trip, addOption } = useTrip();
  const [picking, setPicking] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  if (!trip) return null;
  const days = tripDays(trip.startDate, trip.endDate);

  const addToDay = (date: string) => {
    saveDayPlan({ tripId: trip.id, date, time: '', title: p.name, where: p.address, who: 'everyone' });
    setPicking(false);
    setDone(`Added to ${datesLabel(date)}. See it in Calendar.`);
  };

  const addToVote = async () => {
    const nightly = Number(String(p.price).replace(/[^0-9.]/g, '')) || null;
    const ok = await attempt(
      () => addOption('lodging', { title: p.name, price: nightly, details: { note: [p.kind, p.rating ? `${p.rating} stars on Google (${p.reviews.toLocaleString('en-US')} reviews)` : ''].filter(Boolean).join(' · ') } }),
      'Couldn’t add it to the vote',
    );
    if (ok) setDone('Added to the group vote in Plan, Lodging.');
  };

  return (
    <Card style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {p.photo ? (
          <Image source={{ uri: p.photo }} style={{ width: 64, height: 64, borderRadius: 12 }} accessibilityIgnoresInvertColors />
        ) : (
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: c.accent, fontWeight: '700', fontSize: 16 }}>{rank}</Text>
          </View>
        )}
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ color: c.ink, fontWeight: '700', fontSize: 17 }}>{p.name}</Text>
          <Text style={{ color: c.muted, fontSize: 14 }}>{[p.kind, p.price].filter(Boolean).join(' · ')}</Text>
          {p.rating != null && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <Text style={{ color: c.ink, fontWeight: '700', fontSize: 14 }}>{p.rating.toFixed(1)}</Text>
              <Stars rating={p.rating} />
              <Text style={{ color: c.muted, fontSize: 13 }}>({p.reviews.toLocaleString('en-US')} reviews)</Text>
            </View>
          )}
          {p.address ? <Text style={{ color: c.muted, fontSize: 13 }} numberOfLines={1}>{p.address}</Text> : null}
        </View>
      </View>

      <Button label={bookLabel} icon="open-outline" onPress={() => Linking.openURL(bookingLink(p, category, trip.destination, { start: trip.startDate, end: trip.endDate }))} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <SmallButton icon="map-outline" label="Reviews and map" onPress={() => Linking.openURL(mapsLink(p, trip.destination))} />
        {category === 'stay' ? (
          <SmallButton icon="checkbox-outline" label="Add to vote" onPress={addToVote} />
        ) : (
          <SmallButton icon="calendar-outline" label="Add to a day" onPress={() => setPicking((x) => !x)} />
        )}
      </View>
      {picking &&
        (days.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {days.map((d) => (
              <Pressable key={d} onPress={() => addToDay(d)} accessibilityRole="button" style={{ borderRadius: 999, borderWidth: 1, borderColor: c.accent, paddingHorizontal: 12, paddingVertical: 6 }}>
                <Text style={{ color: c.accent, fontSize: 13 }}>{datesLabel(d).replace(/, \d{4}$/, '')}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <Body muted>Pick the trip dates in Plan first, then add places to a day.</Body>
        ))}
      {done && <Text style={{ color: c.ok, fontWeight: '700', fontSize: 14 }}>{done}</Text>}
    </Card>
  );
}

function SmallButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({ flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', minHeight: 42, borderRadius: radius - 4, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, opacity: pressed ? 0.8 : 1 })}
    >
      <Ionicons name={icon} size={17} color={c.ink} />
      <Text style={{ color: c.ink, fontWeight: '500', fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

function tripDays(start: string | null, end: string | null) {
  if (!start) return [];
  const out: string[] = [];
  const d = new Date(start + 'T12:00');
  const last = new Date((end ?? start) + 'T12:00');
  while (d <= last && out.length < 31) {
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    d.setDate(d.getDate() + 1);
  }
  return out;
}
