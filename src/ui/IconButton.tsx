import type { ComponentRef, ReactNode, Ref } from 'react';
import {
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type View,
  type ViewStyle,
} from 'react-native';
import { colors, radius } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';
import type { Interaction } from './interaction';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  icon: IconName | ReactNode;
  size?: number;
  filled?: boolean;
  style?: StyleProp<ViewStyle>;
  ref?: Ref<ComponentRef<typeof View>>;
};

export function IconButton({
  label,
  icon,
  size = 44,
  filled,
  disabled,
  style,
  ref,
  ...rest
}: Props) {
  return (
    <Pressable
      ref={ref}
      role="button"
      aria-label={label}
      {...(process.env.EXPO_OS === 'web' ? { title: label } : {})}
      hitSlop={size < 44 ? (44 - size) / 2 : 0}
      {...rest}
      disabled={disabled}
      aria-disabled={disabled || undefined}
      style={(state) => {
        const { pressed, hovered } = state as Interaction;
        return [
          styles.base,
          { width: size, height: size },
          filled && styles.filled,
          hovered && !disabled && styles.hovered,
          pressed && styles.pressed,
          disabled && styles.disabled,
          style,
        ];
      }}
    >
      {typeof icon === 'string' ? (
        <Icon name={icon as IconName} size={size < 40 ? 16 : 19} />
      ) : (
        icon
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  filled: { backgroundColor: colors.surface },
  hovered: { backgroundColor: colors.mist },
  pressed: { transform: [{ scale: 0.92 }] },
  disabled: { opacity: 0.3 },
});
