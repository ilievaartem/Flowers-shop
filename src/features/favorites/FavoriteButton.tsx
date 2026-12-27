import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { HeartIcon } from '@/ui/Icon';
import { IconButton } from '@/ui/IconButton';
import { useFavorites } from './store';

type Props = { productId: string; name: string; filled?: boolean; style?: StyleProp<ViewStyle> };

export function FavoriteButton({ productId, name, filled, style }: Props) {
  const on = useFavorites((s) => s.ids.includes(productId));
  const toggle = useFavorites((s) => s.toggle);
  const still = useReducedMotion();
  const scale = useSharedValue(1);
  const beat = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <IconButton
      label={on ? `Remove ${name} from favorites` : `Save ${name} to favorites`}
      aria-pressed={on}
      filled={filled}
      style={style}
      icon={
        <Animated.View style={beat}>
          <HeartIcon filled={on} />
        </Animated.View>
      }
      onPress={() => {
        toggle(productId);
        if (!on && !still) {
          scale.set(
            withSequence(
              withTiming(0.8, { duration: 90 }),
              withSpring(1, { damping: 6, stiffness: 260 }),
            ),
          );
        }
      }}
    />
  );
}
