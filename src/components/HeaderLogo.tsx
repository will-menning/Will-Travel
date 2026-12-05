// The Route W logo in the top-left corner. Tap it to go Home. Every tap plays a
// different trick (hop and spin, wobble, take-off, flip, bounce, heartbeat) and,
// like the loading screen, shows a little travel joke beside it.
import { router } from 'expo-router';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { Text } from '@/components/Text';
import { Logo } from '@/components/Logo';
import { LOADING_JOKES } from '@/data/sample';
import { useColors } from '@/theme';

const native = true;

// A tiny store so the joke can show as a bubble under the header, above the screen.
let currentJoke: { text: string; at: number } | null = null;
const listeners = new Set<() => void>();
function showLogoJoke(text: string) {
  currentJoke = { text, at: Date.now() };
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** The joke bubble. Put it once over the tab screens. */
export function LogoJoke() {
  const c = useColors();
  const joke = useSyncExternalStore(subscribe, () => currentJoke, () => currentJoke);
  const fade = useRef(new Animated.Value(0)).current;
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    if (!joke) return;
    setText(joke.text);
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 200, useNativeDriver: native }).start();
    const t = setTimeout(() => Animated.timing(fade, { toValue: 0, duration: 250, useNativeDriver: native }).start(() => setText(null)), 2400);
    return () => clearTimeout(t);
  }, [joke, fade]);
  if (!text) return null;
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={{
        position: 'absolute', left: 12, top: 6, maxWidth: 300, backgroundColor: c.accent, borderRadius: 12,
        paddingHorizontal: 12, paddingVertical: 8, opacity: fade,
        transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [-6, 0] }) }],
        shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4,
      }}
    >
      <Text style={{ color: c.onAccent, fontSize: 14 }}>{text}</Text>
    </Animated.View>
  );
}
const ease = Easing.out(Easing.cubic);

export function HeaderLogo() {
  const c = useColors();
  const x = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(0)).current;
  const s = useRef(new Animated.Value(1)).current;
  const r = useRef(new Animated.Value(0)).current; // turns, 1 = 360deg
  const fy = useRef(new Animated.Value(0)).current; // flip, 1 = 360deg around the vertical axis
  const last = useRef(-1);

  const to = (v: Animated.Value, toValue: number, duration: number, easing = ease) =>
    Animated.timing(v, { toValue, duration, easing, useNativeDriver: native });

  const tricks: (() => Animated.CompositeAnimation)[] = [
    // Hop and spin, like a trip taking off.
    () => Animated.parallel([
      Animated.sequence([to(y, -8, 220), to(y, 0, 380, Easing.bounce)]),
      Animated.sequence([to(s, 1.18, 220), to(s, 1, 380)]),
      to(r, 1, 650),
    ]),
    // Wobble no-no-no.
    () => Animated.sequence([to(r, 0.04, 90), to(r, -0.04, 120), to(r, 0.03, 110), to(r, -0.02, 100), to(r, 0, 90)]),
    // Take off to the right and land back from the left.
    () => Animated.sequence([
      Animated.parallel([to(x, 40, 280, Easing.in(Easing.cubic)), to(y, -14, 280), to(s, 0.6, 280)]),
      Animated.parallel([to(x, -40, 0), to(y, 0, 0)]),
      Animated.parallel([to(x, 0, 360), to(s, 1, 360)]),
    ]),
    // Passport flip.
    () => to(fy, 1, 700, Easing.inOut(Easing.cubic)),
    // Three little bounces, one per stop on the route.
    () => Animated.sequence([to(y, -6, 120), to(y, 0, 120), to(y, -9, 130), to(y, 0, 130), to(y, -12, 150), to(y, 0, 260, Easing.bounce)]),
    // Heartbeat.
    () => Animated.sequence([to(s, 1.25, 120), to(s, 0.95, 120), to(s, 1.2, 120), to(s, 1, 220)]),
  ];

  const play = () => {
    let pick = Math.floor(Math.random() * tricks.length);
    if (pick === last.current) pick = (pick + 1) % tricks.length;
    last.current = pick;
    [x, y, r, fy].forEach((v) => v.setValue(0));
    s.setValue(1);
    tricks[pick]().start(() => {
      r.setValue(0);
      fy.setValue(0);
    });

    showLogoJoke(LOADING_JOKES[Math.floor(Math.random() * LOADING_JOKES.length)]);
  };

  const rotate = r.interpolate({ inputRange: [-1, 1], outputRange: ['-360deg', '360deg'] });
  const rotateY = fy.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="WayWil, go to Home"
        hitSlop={8}
        onPress={() => {
          play();
          router.navigate('/');
        }}
        style={({ pressed }) => ({ marginLeft: 12, opacity: pressed ? 0.85 : 1 })}
      >
        <Animated.View style={{ transform: [{ translateX: x }, { translateY: y }, { scale: s }, { rotate }, { perspective: 400 }, { rotateY }] }}>
          <Logo size={34} color={c.accent} stopFill={c.surface} />
        </Animated.View>
      </Pressable>
    </View>
  );
}
