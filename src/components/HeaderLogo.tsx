// The Route W logo in the top-left corner. Tap it to go Home. Every tap plays a
// different trick, and finding all of them earns the "Logo Trickster" badge.
import { router } from 'expo-router';
import { useRef } from 'react';
import { Animated, Easing, Pressable } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { sawTrick, unseenTricks, TRICK_COUNT } from '@/state/logoTricks';
import { brand, useColors } from '@/theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const ROUTE = 'M16 32 L33 71 L50 39 L67 71 L82 32';
const ROUTE_LENGTH = 160;
const STOPS: [number, number][] = [[33, 71], [50, 39], [67, 71]];
const ease = Easing.out(Easing.cubic);

export function HeaderLogo() {
  const c = useColors();
  // Moves of the whole logo (these run on the native thread).
  const x = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(0)).current;
  const s = useRef(new Animated.Value(1)).current;
  const r = useRef(new Animated.Value(0)).current; // turns
  const fy = useRef(new Animated.Value(0)).current; // flip turns
  const sx = useRef(new Animated.Value(1)).current; // squash and stretch
  const sy = useRef(new Animated.Value(1)).current;
  const o = useRef(new Animated.Value(1)).current; // fade
  // Changes inside the drawing (these can't use the native driver).
  const draw = useRef(new Animated.Value(0)).current; // 0 = drawn, 1 = hidden
  const dotX = useRef(new Animated.Value(84)).current;
  const dotY = useRef(new Animated.Value(29)).current;
  const dotR = useRef(new Animated.Value(10)).current;
  const last = useRef(-1);

  const t = (v: Animated.Value, toValue: number, duration: number, easing = ease, native = true) =>
    Animated.timing(v, { toValue, duration, easing, useNativeDriver: native });
  const svg = (v: Animated.Value, toValue: number, duration: number, easing = ease) => t(v, toValue, duration, easing, false);

  const tricks: (() => Animated.CompositeAnimation)[] = [
    // 0. Hop and spin.
    () => Animated.parallel([
      Animated.sequence([t(y, -8, 220), t(y, 0, 380, Easing.bounce)]),
      Animated.sequence([t(s, 1.18, 220), t(s, 1, 380)]),
      t(r, 1, 650),
    ]),
    // 1. Wobble.
    () => Animated.sequence([t(r, 0.04, 90), t(r, -0.04, 120), t(r, 0.03, 110), t(r, -0.02, 100), t(r, 0, 90)]),
    // 2. Take off to the right and land back from the left.
    () => Animated.sequence([
      Animated.parallel([t(x, 40, 280, Easing.in(Easing.cubic)), t(y, -14, 280), t(s, 0.6, 280)]),
      Animated.parallel([t(x, -40, 0), t(y, 0, 0)]),
      Animated.parallel([t(x, 0, 360), t(s, 1, 360)]),
    ]),
    // 3. Passport flip.
    () => t(fy, 1, 700, Easing.inOut(Easing.cubic)),
    // 4. Three bounces, one per stop.
    () => Animated.sequence([t(y, -6, 120), t(y, 0, 120), t(y, -9, 130), t(y, 0, 130), t(y, -12, 150), t(y, 0, 260, Easing.bounce)]),
    // 5. Heartbeat.
    () => Animated.sequence([t(s, 1.25, 120), t(s, 0.95, 120), t(s, 1.2, 120), t(s, 1, 220)]),
    // 6. The route draws itself again, like the loading screen.
    () => Animated.sequence([svg(draw, 1, 0), svg(draw, 0, 900, Easing.inOut(Easing.quad))]),
    // 7. The gold destination dot travels the whole route and back home.
    () => {
      const path: [number, number][] = [[16, 32], ...STOPS, [84, 29]];
      const legs = path.map(([px, py]) => Animated.parallel([svg(dotX, px, 170, Easing.inOut(Easing.quad)), svg(dotY, py, 170, Easing.inOut(Easing.quad))]));
      return Animated.sequence([svg(dotR, 7, 120), ...legs, svg(dotR, 13, 120), svg(dotR, 10, 160)]);
    },
    // 8. Shrink to a speck, then pop back.
    () => Animated.sequence([t(s, 0.1, 260, Easing.in(Easing.cubic)), t(s, 1.3, 220), t(s, 1, 260, Easing.bounce)]),
    // 9. Shake its head no.
    () => Animated.sequence([t(x, -6, 70), t(x, 6, 90), t(x, -5, 90), t(x, 4, 80), t(x, -2, 70), t(x, 0, 60)]),
    // 10. Dizzy spin: three fast turns, then a little wobble.
    () => Animated.sequence([t(r, 3, 1100, Easing.inOut(Easing.cubic)), t(r, 3.03, 90), t(r, 2.98, 100), t(r, 3, 90)]),
    // 11. Squash and stretch, like a rubber ball.
    () => Animated.sequence([
      Animated.parallel([t(sx, 1.35, 140), t(sy, 0.65, 140)]),
      Animated.parallel([t(sx, 0.75, 160), t(sy, 1.35, 160), t(y, -10, 160)]),
      Animated.parallel([t(sx, 1, 300, Easing.bounce), t(sy, 1, 300, Easing.bounce), t(y, 0, 300, Easing.bounce)]),
    ]),
    // 12. The route rewinds backwards, then draws forward again.
    () => Animated.sequence([svg(draw, -1, 500, Easing.in(Easing.quad)), svg(draw, 0, 700, Easing.out(Easing.quad))]),
    // 13. Sunrise: the gold dot glows big, then settles.
    () => Animated.sequence([svg(dotR, 22, 450, Easing.out(Easing.back(2))), svg(dotR, 10, 500, Easing.inOut(Easing.quad))]),
    // 14. Rolls away to the right and rolls back in from the left.
    () => Animated.sequence([
      Animated.parallel([t(x, 45, 380, Easing.in(Easing.quad)), t(r, 1, 380, Easing.in(Easing.quad))]),
      Animated.parallel([t(x, -45, 0), t(r, -1, 0)]),
      Animated.parallel([t(x, 0, 420), t(r, 0, 420)]),
    ]),
    // 15. Peekaboo: vanishes, then pops back.
    () => Animated.sequence([t(o, 0, 250), Animated.delay(250), Animated.parallel([t(o, 1, 150), Animated.sequence([t(s, 1.25, 150), t(s, 1, 250)])])]),
  ];

  const play = () => {
    // Show a trick you haven't seen yet when there is one, so the badge is reachable.
    const fresh = unseenTricks();
    let pick = fresh.length ? fresh[Math.floor(Math.random() * fresh.length)] : Math.floor(Math.random() * TRICK_COUNT);
    if (pick === last.current && !fresh.length) pick = (pick + 1) % TRICK_COUNT;
    last.current = pick;
    [x, y, r, fy, draw].forEach((v) => v.setValue(0));
    [s, sx, sy, o].forEach((v) => v.setValue(1));
    dotR.setValue(10);
    tricks[pick]().start(() => {
      r.setValue(0);
      fy.setValue(0);
    });
    sawTrick(pick);
  };

  const rotate = r.interpolate({ inputRange: [-1, 3.1], outputRange: ['-360deg', '1116deg'] });
  const rotateY = fy.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const dashOffset = draw.interpolate({ inputRange: [-1, 0, 1], outputRange: [-ROUTE_LENGTH, 0, ROUTE_LENGTH] });
  const stopsOpacity = draw.interpolate({ inputRange: [-1, -0.3, 0, 0.3, 1], outputRange: [0, 0.2, 1, 0.2, 0] });

  return (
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
      <Animated.View style={{ opacity: o, transform: [{ translateX: x }, { translateY: y }, { scale: s }, { scaleX: sx }, { scaleY: sy }, { rotate }, { perspective: 400 }, { rotateY }] }}>
        <Svg width={34} height={34} viewBox="0 0 100 100">
          <AnimatedPath
            d={ROUTE}
            fill="none"
            stroke={c.accent}
            strokeWidth={9}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={`${ROUTE_LENGTH} ${ROUTE_LENGTH}`}
            strokeDashoffset={dashOffset}
          />
          <Circle cx={16} cy={32} r={7.5} fill={c.accent} />
          {STOPS.map(([cx, cy]) => (
            <AnimatedCircle key={cx} cx={cx} cy={cy} r={6} fill={c.surface} stroke={c.accent} strokeWidth={4.5} opacity={stopsOpacity} />
          ))}
          <AnimatedCircle cx={dotX} cy={dotY} r={dotR} fill={brand.gold} />
        </Svg>
      </Animated.View>
    </Pressable>
  );
}
