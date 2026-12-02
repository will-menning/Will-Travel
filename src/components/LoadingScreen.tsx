// The opening screen: logo, name, and a few random travel jokes.
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { LOADING_DONE, LOADING_JOKES } from '@/data/sample';
import { brand } from '@/theme';
import { Logo } from './Logo';

const shuffle = <T,>(list: T[]) => [...list].sort(() => Math.random() - 0.5);

export function LoadingScreen({ onDone }: { onDone: () => void }) {
  const lines = useMemo(
    () => [...shuffle(LOADING_JOKES).slice(0, 3), shuffle(LOADING_DONE)[0]],
    [],
  );
  const [i, setI] = useState(0);

  useEffect(() => {
    if (i >= lines.length - 1) {
      const t = setTimeout(onDone, 1200);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setI(i + 1), 1300);
    return () => clearTimeout(t);
  }, [i, lines.length, onDone]);

  return (
    <Pressable style={styles.wrap} onPress={onDone} accessibilityLabel="Loading Will Travel. Tap to skip.">
      <Logo size={110} color="#FFFFFF" stopFill={brand.teal} />
      <Text style={styles.name}>
        will <Text style={{ color: brand.gold }}>travel</Text>
      </Text>
      <Text style={styles.tag} accessibilityLiveRegion="polite">
        {lines[i]}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: brand.teal, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 },
  name: { color: '#FFFFFF', fontSize: 36, fontWeight: '700', letterSpacing: -0.5 },
  tag: { color: '#FFFFFF', opacity: 0.9, fontSize: 17, textAlign: 'center', minHeight: 26 },
});
