// Small building blocks reused on every screen.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { Alert, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { Text } from '@/components/Text';
import { usePhotos } from '@/state/photos';
import { useTrip } from '@/state/TripStore';
import { font, radius, useColors } from '@/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export { Ionicons };

export function Screen({ children }: { children: ReactNode }) {
  const c = useColors();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{ padding: 16, gap: 18, paddingBottom: 40 }}
    >
      {children}
    </ScrollView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const c = useColors();
  return (
    <View
      style={[
        { backgroundColor: c.surface, borderColor: c.line, borderWidth: 1, borderRadius: radius, padding: 16, gap: 10 },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function H1({ children }: { children: ReactNode }) {
  const c = useColors();
  return <Text style={[styles.h1, { color: c.ink }]}>{children}</Text>;
}
export function H2({ children }: { children: ReactNode }) {
  const c = useColors();
  return <Text style={[styles.h2, { color: c.ink }]}>{children}</Text>;
}
export function Body({ children, muted, bold }: { children: ReactNode; muted?: boolean; bold?: boolean }) {
  const c = useColors();
  return (
    <Text style={{ color: muted ? c.muted : c.ink, fontSize: 16, lineHeight: 23, fontWeight: bold ? '700' : '400' }}>
      {children}
    </Text>
  );
}
export function Eyebrow({ children }: { children: ReactNode }) {
  const c = useColors();
  return <Text style={[styles.eyebrow, { color: c.muted }]}>{children}</Text>;
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  icon?: IconName;
  ghost?: boolean;
  disabled?: boolean;
};
export function Button({ label, onPress, icon, ghost, disabled }: ButtonProps) {
  const c = useColors();
  const fg = ghost ? c.ink : c.onAccent;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        {
          backgroundColor: ghost ? c.surface : c.accent,
          borderColor: ghost ? c.line : c.accent,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
      ]}
    >
      {icon && <Ionicons name={icon} size={20} color={fg} />}
      <Text style={{ color: fg, fontWeight: '700', fontSize: 16 }}>{label}</Text>
    </Pressable>
  );
}

export function Avatar({ id, size = 40, name, color }: { id: string | null | undefined; size?: number; name?: string; color?: string }) {
  const { memberById, myId } = useTrip();
  const m = memberById(id);
  const label = name ?? m?.name ?? '?';
  const photo = usePhotos().avatar;
  if (photo && id && id === myId) {
    return <Image source={{ uri: photo }} style={{ width: size, height: size, borderRadius: size / 2 }} accessibilityLabel={label} />;
  }
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color ?? m?.color ?? '#666',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.42 }}>{label.slice(0, 1)}</Text>
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 12 }, style]}>{children}</View>;
}

export function ListItem({
  icon,
  title,
  subtitle,
  onPress,
  right,
}: {
  icon?: IconName;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  right?: ReactNode;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        { flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 12, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      {icon && (
        <View style={[styles.iconBox, { backgroundColor: c.accentSoft }]}>
          <Ionicons name={icon} size={22} color={c.accent} />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.ink, fontWeight: '700', fontSize: 16 }}>{title}</Text>
        {subtitle ? <Text style={{ color: c.muted, fontSize: 14 }}>{subtitle}</Text> : null}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={20} color={c.muted} /> : null)}
    </Pressable>
  );
}

export function Chip({ label, tone }: { label: string; tone?: 'ok' | 'gold' }) {
  const c = useColors();
  const col = tone === 'ok' ? c.ok : tone === 'gold' ? c.gold : c.muted;
  return (
    <View style={{ alignSelf: 'flex-start', borderWidth: 1, borderColor: col, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
      <Text style={{ color: col, fontWeight: '700', fontSize: 13 }}>{label}</Text>
    </View>
  );
}

/** A labelled text box. */
export function Field({ label, ...props }: TextInputProps & { label?: string }) {
  const c = useColors();
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={{ color: c.ink, fontWeight: '700', fontSize: 15 }}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={c.muted}
        accessibilityLabel={label ?? props.placeholder}
        {...props}
        style={[
          { minHeight: 50, borderWidth: 1, borderColor: c.muted, borderRadius: 12, paddingHorizontal: 14, fontSize: 17, fontFamily: font.regular, color: c.ink, backgroundColor: c.surface },
          props.multiline ? { minHeight: 80, paddingTop: 12, textAlignVertical: 'top' } : null,
          props.style,
        ]}
      />
    </View>
  );
}

/** Show a problem to the person in plain words. */
export function showError(e: unknown, title = 'That didn’t work') {
  const msg = e instanceof Error ? e.message : String(e);
  if (Platform.OS === 'web') globalThis.alert?.(`${title}\n\n${msg}`);
  else Alert.alert(title, msg);
}

/** Run an action and show any error. */
export async function attempt(fn: () => Promise<unknown>, title?: string) {
  try {
    await fn();
    return true;
  } catch (e) {
    showError(e, title);
    return false;
  }
}

/** A short gold note, for things like "these are sample prices". */
export function Notice({ children }: { children: ReactNode }) {
  const c = useColors();
  return (
    <View style={{ borderLeftWidth: 5, borderLeftColor: c.gold, backgroundColor: c.goldSoft, padding: 10, borderRadius: 8 }}>
      <Text style={{ color: c.ink, fontSize: 14, lineHeight: 20 }}>{children}</Text>
    </View>
  );
}

/** A friendly empty screen: what's missing, and one button to fix it. */
export function EmptyState({ icon, title, body, action, onAction }: { icon: IconName; title: string; body: string; action?: string; onAction?: () => void }) {
  const c = useColors();
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
      <View style={[styles.iconBox, { width: 56, height: 56, borderRadius: 28, backgroundColor: c.accentSoft }]}>
        <Ionicons name={icon} size={28} color={c.accent} />
      </View>
      <H2>{title}</H2>
      <Text style={{ color: c.muted, fontSize: 16, lineHeight: 23, textAlign: 'center' }}>{body}</Text>
      {action && onAction ? <View style={{ alignSelf: 'stretch', marginTop: 4 }}><Button label={action} onPress={onAction} /></View> : null}
    </Card>
  );
}

export function SampleBanner() {
  if (useTrip().mode !== 'demo') return null;
  return <Notice>This is a sample trip to look around. Changes you make here aren’t saved.</Notice>;
}

const styles = StyleSheet.create({
  h1: { fontSize: 28, fontWeight: '700' },
  h2: { fontSize: 21, fontWeight: '700' },
  eyebrow: { fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', fontWeight: '700' },
  btn: {
    minHeight: 48,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  iconBox: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});

/**
 * A "are you sure?" box that works on phones and on the web
 * (the phone's built-in alert doesn't show buttons on the web).
 * If `typeToConfirm` is set, the person must type that word first.
 */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  typeToConfirm,
  busy,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  typeToConfirm?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const c = useColors();
  const [typed, setTyped] = useState('');
  useEffect(() => {
    if (!visible) setTyped('');
  }, [visible]);
  const ready = !typeToConfirm || typed.trim().toLowerCase() === typeToConfirm.trim().toLowerCase();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 }}>
        <View accessibilityRole="alert" style={{ backgroundColor: c.surface, borderRadius: radius, padding: 20, gap: 14, maxWidth: 420, width: '100%', alignSelf: 'center' }}>
          <Text style={[styles.h2, { color: c.ink }]}>{title}</Text>
          <Text style={{ color: c.ink, fontSize: 16, lineHeight: 23 }}>{message}</Text>
          {typeToConfirm ? (
            <Field
              label={`Type ${typeToConfirm} to confirm`}
              placeholder={typeToConfirm}
              value={typed}
              onChangeText={setTyped}
              autoCapitalize="none"
              autoCorrect={false}
            />
          ) : null}
          <Pressable
            accessibilityRole="button"
            disabled={!ready || busy}
            onPress={onConfirm}
            style={[styles.btn, { backgroundColor: c.danger, borderColor: c.danger, opacity: !ready || busy ? 0.5 : 1 }]}
          >
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>{busy ? 'Working…' : confirmLabel}</Text>
          </Pressable>
          <Button label="Cancel" ghost onPress={onCancel} />
        </View>
      </View>
    </Modal>
  );
}
