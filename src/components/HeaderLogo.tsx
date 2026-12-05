// The Route W logo in the top-left corner. Tap it to go Home: the W hops and
// spins once, like a trip taking off. Long-press to see the app name.
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { Text } from '@/components/Text';
import { Logo } from '@/components/Logo';
import { useColors } from '@/theme';

export function HeaderLogo() {
  const c = useColors();
  const hop = useRef(new Animated.Value(0)).current;
  const [showName, setShowName] = useState(false);

  const play = () => {
    hop.setValue(0);
    Animated.timing(hop, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  };

  const translateY = hop.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, -8, 0] });
  const scale = hop.interpolate({ inputRange: [0, 0.35, 1], outputRange: [1, 1.18, 1] });
  const rotate = hop.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="WayWil, go to Home"
      hitSlop={8}
      onPress={() => {
        play();
        router.navigate('/');
      }}
      onLongPress={() => {
        play();
        setShowName(true);
        setTimeout(() => setShowName(false), 1800);
      }}
      style={({ pressed }) => ({ marginLeft: 12, flexDirection: 'row', alignItems: 'center', gap: 6, opacity: pressed ? 0.8 : 1 })}
    >
      <Animated.View style={{ transform: [{ translateY }, { scale }, { rotate }] }}>
        <Logo size={34} color={c.accent} stopFill={c.surface} />
      </Animated.View>
      {showName && (
        <View>
          <Text style={{ color: c.ink, fontWeight: '700', fontSize: 17 }}>
            way<Text style={{ color: c.gold }}>wil</Text>
          </Text>
        </View>
      )}
    </Pressable>
  );
}
