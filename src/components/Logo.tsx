// The "Route W" logo: a W drawn as a travel route ending at a gold destination.
import Svg, { Circle, Path } from 'react-native-svg';
import { brand } from '@/theme';

type Props = { size?: number; color?: string; stopFill?: string };

export function Logo({ size = 40, color = brand.teal, stopFill = '#FFFFFF' }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Will Travel">
      <Path
        d="M16 32 L33 71 L50 39 L67 71 L82 32"
        fill="none"
        stroke={color}
        strokeWidth={9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={16} cy={32} r={7.5} fill={color} />
      {[
        [33, 71],
        [50, 39],
        [67, 71],
      ].map(([cx, cy]) => (
        <Circle key={cx} cx={cx} cy={cy} r={6} fill={stopFill} stroke={color} strokeWidth={4.5} />
      ))}
      <Circle cx={84} cy={29} r={10} fill={brand.gold} />
    </Svg>
  );
}
