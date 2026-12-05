// Profile: a cover with your photo and home, travel stats, passport stamps, and 30 badges.
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, View, type TextStyle } from 'react-native';
import { Text } from '@/components/Text';
import Svg, { Circle, Path } from 'react-native-svg';
import { Ionicons, type IconName } from '@/components/ui';
import { ACHIEVEMENTS, STAMPS, type Achievement, type BadgeCategory } from '@/data/sample';
import { usePref } from '@/lib/prefs';
import { useTrickBadge } from '@/state/logoTricks';
import { pickPhoto, removePhoto, usePhotos } from '@/state/photos';
import { useTrip } from '@/state/TripStore';
import { brand, font, radius, useColors, type Colors } from '@/theme';

// Cover backgrounds you can pick from. Your pick is saved on this device.
const COVERS = [
  { id: 'teal', name: 'Teal', bg: brand.teal, line: 'rgba(255,255,255,0.16)', dot: brand.gold },
  { id: 'night', name: 'Night', bg: '#152536', line: 'rgba(94,211,200,0.22)', dot: brand.gold },
  { id: 'gold', name: 'Gold', bg: '#B07A12', line: 'rgba(255,255,255,0.2)', dot: '#FFFFFF' },
  { id: 'sea', name: 'Sea', bg: '#2D5DA8', line: 'rgba(255,255,255,0.18)', dot: brand.gold },
] as const;

const FILTERS = ['All', 'Earned', 'In progress', 'Travel', 'Team', 'Explore', 'Planning'] as const;
type Filter = (typeof FILTERS)[number];

const isEarned = (a: Achievement) => !!a.earned;

export default function Me() {
  const c = useColors();
  const { myName, signOut, me, myId, trips, memberById } = useTrip();
  const [savedCover, setCoverId] = usePref<string>('waywil:cover', 'teal');
  const [picking, setPicking] = useState(false);
  const photos = usePhotos();
  const [photoMenu, setPhotoMenu] = useState(false);
  const [filter, setFilter] = useState<Filter>('All');

  const trickBadge = useTrickBadge();
  const ALL = useMemo(() => [...ACHIEVEMENTS, trickBadge], [trickBadge]);
  const cover = COVERS.find((x) => x.id === savedCover) ?? COVERS[0];
  const coverId = cover.id;
  const earned = ALL.filter(isEarned);
  const countries = new Set(STAMPS.map((s) => s.country)).size;
  const home = [me?.city, me?.country].filter(Boolean).join(', ');
  const avatarColor = memberById(myId)?.color ?? brand.teal;

  const badges = useMemo(() => {
    if (filter === 'All') return ALL;
    if (filter === 'Earned') return ALL.filter(isEarned);
    if (filter === 'In progress') return ALL.filter((a) => !a.earned && a.have > 0);
    return ALL.filter((a) => a.category === (filter as BadgeCategory));
  }, [filter, ALL]);

  const t = text(c);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ paddingBottom: 48 }}>
      {/* Cover */}
      <View style={{ height: 150, backgroundColor: cover.bg, overflow: 'hidden' }}>
        {photos.cover ? (
          <Image source={{ uri: photos.cover }} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" accessibilityIgnoresInvertColors />
        ) : (
          <CoverRoutes line={cover.line} dot={cover.dot} />
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Change cover background"
          onPress={() => setPicking((p) => !p)}
          style={({ pressed }) => ({
            position: 'absolute', right: 12, top: 12, flexDirection: 'row', alignItems: 'center', gap: 6,
            backgroundColor: 'rgba(0,0,0,0.28)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7, opacity: pressed ? 0.8 : 1,
          })}
        >
          <Ionicons name="color-palette-outline" size={16} color="#fff" />
          <Text style={{ color: '#fff', fontFamily: font.medium, fontSize: 13 }}>Cover</Text>
        </Pressable>
      </View>

      {picking && (
        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12, justifyContent: 'flex-end' }}>
          {COVERS.map((x) => (
            <Pressable
              key={x.id}
              accessibilityRole="button"
              accessibilityLabel={`${x.name} cover`}
              accessibilityState={{ selected: x.id === coverId }}
              onPress={() => { setCoverId(x.id); removePhoto('cover'); setPicking(false); }}
              style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: x.bg, borderWidth: 3, borderColor: !photos.cover && x.id === coverId ? c.ink : c.surface }}
            />
          ))}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Use a photo as your cover"
            onPress={async () => { if (await pickPhoto('cover')) setPicking(false); }}
            style={{ height: 34, borderRadius: 17, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.surface, borderWidth: photos.cover ? 3 : 1, borderColor: photos.cover ? c.ink : c.line }}
          >
            <Ionicons name="image-outline" size={16} color={c.ink} />
            <Text style={{ color: c.ink, fontFamily: font.medium, fontSize: 13 }}>Photo</Text>
          </Pressable>
        </View>
      )}

      {/* Identity */}
      <View style={{ paddingHorizontal: 20, marginTop: picking ? -8 : -48, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={photos.avatar ? 'Change or remove your profile photo' : 'Add a profile photo'}
            onPress={() => (photos.avatar ? setPhotoMenu((x) => !x) : pickPhoto('avatar'))}
            style={{ width: 104, height: 104, borderRadius: 52, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}
          >
            {photos.avatar ? (
              <Image source={{ uri: photos.avatar }} style={{ width: 94, height: 94, borderRadius: 47 }} accessibilityIgnoresInvertColors />
            ) : (
              <View style={{ width: 94, height: 94, borderRadius: 47, backgroundColor: avatarColor, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#fff', fontFamily: font.semibold, fontSize: 40 }}>{(myName || '?').slice(0, 1)}</Text>
              </View>
            )}
            <View style={{ position: 'absolute', right: 4, bottom: 4, width: 30, height: 30, borderRadius: 15, backgroundColor: c.accent, borderWidth: 3, borderColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="camera" size={14} color={c.onAccent} />
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/profile')}
            style={({ pressed }) => ({
              flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface,
              borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9, opacity: pressed ? 0.8 : 1,
            })}
          >
            <Ionicons name="create-outline" size={17} color={c.ink} />
            <Text style={[t.body, { fontFamily: font.medium, fontSize: 14 }]}>Edit profile</Text>
          </Pressable>
        </View>

        {photoMenu && photos.avatar && (
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <Pressable accessibilityRole="button" onPress={async () => { if (await pickPhoto('avatar')) setPhotoMenu(false); }}>
              <Text style={{ color: c.accent, fontFamily: font.semibold, fontSize: 15 }}>Choose a new photo</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => { removePhoto('avatar'); setPhotoMenu(false); }}>
              <Text style={{ color: c.danger, fontFamily: font.semibold, fontSize: 15 }}>Remove photo</Text>
            </Pressable>
          </View>
        )}
        <View style={{ gap: 4 }}>
          <Text style={t.name}>{myName}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="home-outline" size={16} color={c.muted} />
            <Text style={t.muted}>{home || 'Add your home city and country'}</Text>
          </View>
        </View>

        {/* Stats */}
        <View style={{ flexDirection: 'row', backgroundColor: c.surface, borderRadius: radius, borderWidth: 1, borderColor: c.line, paddingVertical: 14 }}>
          {[
            [countries, countries === 1 ? 'Country' : 'Countries'],
            [STAMPS.length, 'Cities'],
            [earned.length, 'Badges'],
            [trips.length, trips.length === 1 ? 'Trip' : 'Trips'],
          ].map(([n, l], i) => (
            <View key={l} style={{ flex: 1, alignItems: 'center', gap: 2, borderLeftWidth: i ? 1 : 0, borderLeftColor: c.line }}>
              <Text style={{ color: c.accent, fontFamily: font.semibold, fontSize: 22 }}>{n}</Text>
              <Text style={[t.muted, { fontSize: 13 }]}>{l}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Passport stamps */}
      <SectionHeader title="Passport stamps" note={`${STAMPS.length} places`} t={t} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12, paddingVertical: 4 }}>
        {STAMPS.map((s, i) => (
          <Stamp key={s.city} city={s.city} country={s.country} when={s.when} tone={i % 2 ? c.gold : c.accent} tilt={i % 3 === 0 ? -8 : i % 3 === 1 ? 5 : -3} c={c} />
        ))}
      </ScrollView>

      {/* Badges */}
      <SectionHeader title="Badges" note={`${earned.length} of ${ALL.length} earned`} t={t} />
      <View style={{ paddingHorizontal: 20, gap: 12 }}>
        <Bar value={earned.length / ALL.length} color={c.gold} track={c.line} height={8} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -20 }}>
          <View style={{ width: 12 }} />
          {FILTERS.map((f) => {
            const on = f === filter;
            return (
              <Pressable
                key={f}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setFilter(f)}
                style={{ borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: on ? c.accent : c.surface, borderWidth: 1, borderColor: on ? c.accent : c.line }}
              >
                <Text style={{ color: on ? c.onAccent : c.ink, fontFamily: font.medium, fontSize: 14 }}>{f}</Text>
              </Pressable>
            );
          })}
          <View style={{ width: 12 }} />
        </ScrollView>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {badges.map((a) => (
            <BadgeTile key={a.id} a={a} c={c} t={t} />
          ))}
          {badges.length === 0 && <Text style={t.muted}>Nothing here yet.</Text>}
        </View>
      </View>

      {/* Account */}
      <View style={{ marginHorizontal: 20, marginTop: 28, backgroundColor: c.surface, borderRadius: radius, borderWidth: 1, borderColor: c.line }}>
        {(
          [
            ['wallet-outline', 'Payment apps', () => router.push('/profile')],
            ['people-outline', 'Friends', () => router.push('/friends')],
            ['settings-outline', 'Settings', () => router.push('/settings')],
            ['log-out-outline', 'Sign out', async () => { await signOut(); router.replace('/login'); }],
          ] as [IconName, string, () => void][]
        ).map(([icon, label, go], i) => (
          <Pressable
            key={label}
            accessibilityRole="button"
            onPress={go}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 15, borderTopWidth: i ? 1 : 0, borderTopColor: c.line, opacity: pressed ? 0.7 : 1 })}
          >
            <Ionicons name={icon} size={21} color={label === 'Sign out' ? c.danger : c.accent} />
            <Text style={[t.body, { flex: 1, color: label === 'Sign out' ? c.danger : c.ink }]}>{label}</Text>
            {label !== 'Sign out' && <Ionicons name="chevron-forward" size={18} color={c.muted} />}
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

function text(c: Colors) {
  return {
    name: { color: c.ink, fontFamily: font.semibold, fontSize: 26 } as TextStyle,
    h2: { color: c.ink, fontFamily: font.semibold, fontSize: 19 } as TextStyle,
    body: { color: c.ink, fontFamily: font.regular, fontSize: 16 } as TextStyle,
    muted: { color: c.muted, fontFamily: font.regular, fontSize: 15 } as TextStyle,
    small: { color: c.muted, fontFamily: font.regular, fontSize: 13, lineHeight: 18 } as TextStyle,
  };
}
type T = ReturnType<typeof text>;

function SectionHeader({ title, note, t }: { title: string; note: string; t: T }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 20, marginTop: 28, marginBottom: 12 }}>
      <Text style={t.h2}>{title}</Text>
      <Text style={t.small}>{note}</Text>
    </View>
  );
}

function Bar({ value, color, track, height = 6 }: { value: number; color: string; track: string; height?: number }) {
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }}>
      <View style={{ width: `${Math.round(Math.min(1, value) * 100)}%`, height: '100%', backgroundColor: color, borderRadius: height / 2 }} />
    </View>
  );
}

/** A round passport stamp: dashed outer ring, city in the middle. */
function Stamp({ city, country, when, tone, tilt, c }: { city: string; country: string; when: string; tone: string; tilt: number; c: Colors }) {
  return (
    <View style={{ width: 112, alignItems: 'center', gap: 6 }} accessibilityLabel={`${city}, ${country}, ${when}`}>
      <View style={{ width: 104, height: 104, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: `${tilt}deg` }] }}>
        <Svg width={104} height={104} style={{ position: 'absolute' }}>
          <Circle cx={52} cy={52} r={49} fill={c.surface} stroke={tone} strokeWidth={2} strokeDasharray="4 3" />
          <Circle cx={52} cy={52} r={41} fill="none" stroke={tone} strokeWidth={1.5} />
        </Svg>
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: tone, fontFamily: font.bold, fontSize: 13, letterSpacing: 0.5, textTransform: 'uppercase', maxWidth: 72, textAlign: 'center' }}>
          {city}
        </Text>
        <View style={{ width: 40, height: 1.5, backgroundColor: tone, marginVertical: 4 }} />
        <Text style={{ color: tone, fontFamily: font.medium, fontSize: 11 }}>{when}</Text>
      </View>
      <Text style={{ color: c.muted, fontFamily: font.regular, fontSize: 12 }}>{country}</Text>
    </View>
  );
}

function BadgeTile({ a, c, t }: { a: Achievement; c: Colors; t: T }) {
  const done = isEarned(a);
  return (
    <View
      style={{
        flexGrow: 1, flexBasis: '45%', backgroundColor: c.surface, borderRadius: radius, borderWidth: 1,
        borderColor: done ? c.gold : c.line, padding: 14, gap: 8,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View
          style={{
            width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
            backgroundColor: done ? c.goldSoft : c.bg, borderWidth: 2, borderColor: done ? c.gold : c.line, borderStyle: done ? 'solid' : 'dashed',
          }}
        >
          <Ionicons name={a.icon as IconName} size={21} color={done ? c.gold : c.muted} />
        </View>
        <Text style={[t.small, { fontSize: 12 }]}>{a.category}</Text>
      </View>
      <Text style={{ color: c.ink, fontFamily: font.semibold, fontSize: 15 }}>{a.name}</Text>
      <Text style={t.small}>{a.how}</Text>
      <View style={{ marginTop: 'auto', gap: 5 }}>
        {done ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Ionicons name="checkmark-circle" size={15} color={c.gold} />
            <Text style={{ color: c.gold, fontFamily: font.medium, fontSize: 12 }}>Earned {a.earned}</Text>
          </View>
        ) : (
          <>
            <Bar value={a.have / a.need} color={c.accent} track={c.line} />
            <Text style={[t.small, { fontSize: 12 }]}>{a.have} of {a.need}</Text>
          </>
        )}
      </View>
    </View>
  );
}

/** Faint travel routes across the cover, echoing the Route W logo. */
function CoverRoutes({ line, dot }: { line: string; dot: string }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute' }}>
      <Path d="M-10 120 C 60 60, 120 140, 190 80 S 320 20, 420 70" stroke={line} strokeWidth={3} fill="none" strokeDasharray="2 10" strokeLinecap="round" />
      <Path d="M-10 40 C 80 10, 150 70, 230 40 S 360 110, 420 100" stroke={line} strokeWidth={2} fill="none" />
      <Path d="M250 128 L270 92 L290 118 L310 82 L330 112" stroke={line} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={190} cy={80} r={5} fill={line} />
      <Circle cx={333} cy={108} r={7} fill={dot} />
    </Svg>
  );
}
