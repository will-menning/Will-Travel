// Colors and spacing used across the app, ported from the prototype.
// Change a color here and it updates everywhere.
import { useColorScheme } from 'react-native';

const light = {
  bg: '#F2F5F7',
  surface: '#FFFFFF',
  ink: '#0F1C2A',
  muted: '#3D4B59',
  line: '#C3CED8',
  accent: '#0B6E69',
  onAccent: '#FFFFFF',
  accentSoft: '#DCF0EC',
  gold: '#7A4F00',
  goldSoft: '#FBE7B8',
  danger: '#A8231C',
  ok: '#1C6630',
  land: '#E6ECE1',
  water: '#B9D8E8',
  park: '#C9E0BC',
  road: '#E0A74A',
};

const dark: typeof light = {
  bg: '#0D161F',
  surface: '#16222E',
  ink: '#EEF3F7',
  muted: '#B9C5D0',
  line: '#34495C',
  accent: '#5ED3C8',
  onAccent: '#05201D',
  accentSoft: '#143836',
  gold: '#F5C65B',
  goldSoft: '#3A2D10',
  danger: '#FF9A90',
  ok: '#86DE98',
  land: '#1B2721',
  water: '#173A4D',
  park: '#21402B',
  road: '#9C7634',
};

export type Colors = typeof light;

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}

export const radius = 16;
export const brand = { teal: '#0B6E69', tealDark: '#08524E', gold: '#F5C65B' };

// Lexend, the brand font. Loaded in src/app/_layout.tsx.
export const font = {
  regular: 'Lexend_400Regular',
  medium: 'Lexend_500Medium',
  semibold: 'Lexend_600SemiBold',
  bold: 'Lexend_700Bold',
};
