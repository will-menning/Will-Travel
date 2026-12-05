// The app's Text: the same as React Native's, but always in the Lexend brand font.
// A bold weight picks the matching Lexend file, so every screen looks the same
// on iPhone, Android and the web.
import { StyleSheet, Text as RNText, type TextProps, type TextStyle } from 'react-native';
import { font } from '@/theme';

const BY_WEIGHT: Record<string, string> = {
  normal: font.regular,
  '100': font.regular,
  '200': font.regular,
  '300': font.regular,
  '400': font.regular,
  '500': font.medium,
  '600': font.semibold,
  '700': font.semibold,
  bold: font.semibold,
  '800': font.bold,
  '900': font.bold,
};

/** Style for Lexend at a given weight. Use it for text boxes and header titles. */
export function lexend(weight?: TextStyle['fontWeight']): TextStyle {
  return { fontFamily: BY_WEIGHT[String(weight ?? '400')] ?? font.regular, fontWeight: 'normal' };
}

export function Text({ style, ...rest }: TextProps) {
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  if (flat.fontFamily) return <RNText {...rest} style={style} />;
  return <RNText {...rest} style={[style, lexend(flat.fontWeight)]} />;
}
