import { useEffect } from 'react';
import type { DimensionValue, StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { colors, radius } from '@/theme/tokens';

type Props = { width?: DimensionValue; height?: DimensionValue; style?: StyleProp<ViewStyle> };

export function Skeleton({ width = '100%', height, style }: Props) {
  const still = useReducedMotion();
  const glow = useSharedValue(1);
  useEffect(() => {
    if (!still) glow.set(withRepeat(withTiming(0.5, { duration: 850 }), -1, true));
  }, [glow, still]);
  const animated = useAnimatedStyle(() => ({ opacity: glow.value }));
  return (
    <Animated.View
      aria-hidden
      style={[
        { width, height, backgroundColor: colors.mist, borderRadius: radius.sm },
        style,
        animated,
      ]}
    />
  );
}
