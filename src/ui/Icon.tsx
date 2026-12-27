import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import Svg, { Path } from 'react-native-svg';
import { colors } from '@/theme/tokens';

export type IconName = ComponentProps<typeof Feather>['name'];
type Props = { name: IconName; size?: number; color?: string };

/** Always decorative: the control around it carries the accessible name. */
export function Icon({ name, size = 20, color = colors.ink }: Props) {
  return (
    <Feather name={name} size={size} color={color} aria-hidden importantForAccessibility="no" />
  );
}

export function HeartIcon({ filled, size = 20 }: { filled: boolean; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <Path
        d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"
        fill={filled ? colors.sweetpeaDeep : 'none'}
        stroke={filled ? colors.sweetpeaDeep : colors.ink}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
