import type { Href } from 'expo-router';
import type { ComponentRef, ReactNode, Ref } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, radius, space } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';
import type { Interaction } from './interaction';
import { PressLink } from './PressLink';
import { Text } from './Text';

type Tone = 'primary' | 'secondary' | 'quiet' | 'light';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  tone?: Tone;
  icon?: IconName;
  loading?: boolean;
  /** Goes to another screen: rendered as a real link on the web. */
  href?: Href;
  /** Shown at the far end, usually a price. */
  trailing?: ReactNode;
  style?: StyleProp<ViewStyle>;
  ref?: Ref<ComponentRef<typeof View>>;
};

const face: Record<
  Tone,
  { bg: string; hover: string; text: keyof typeof colors; border?: string }
> = {
  primary: { bg: colors.ink, hover: '#47303F', text: 'onInk' },
  secondary: { bg: 'transparent', hover: colors.mist, text: 'ink', border: colors.ink },
  quiet: { bg: 'transparent', hover: colors.mist, text: 'ink' },
  light: { bg: colors.surface, hover: colors.mist, text: 'ink' },
};

export function Button({
  label,
  tone = 'primary',
  icon,
  loading = false,
  trailing,
  disabled,
  href,
  style,
  ref,
  ...rest
}: Props) {
  const look = face[tone];
  const off = disabled || loading;
  const base: PressableProps['style'] = (state) => {
    const { pressed, hovered } = state as Interaction;
    return [
      styles.base,
      { backgroundColor: hovered && !off ? look.hover : look.bg },
      look.border ? { borderWidth: 1, borderColor: look.border } : null,
      pressed && styles.pressed,
      off && !loading && styles.disabled,
      trailing ? styles.spread : null,
      style,
    ];
  };
  const content = (
    <>
      <View style={styles.row}>
        {loading ? (
          <ActivityIndicator size="small" color={colors[look.text]} />
        ) : icon ? (
          <Icon name={icon} size={18} color={colors[look.text]} />
        ) : null}
        <Text variant="label" color={look.text}>
          {label}
        </Text>
      </View>
      {trailing}
    </>
  );
  if (href) {
    return (
      <PressLink href={href} {...rest} style={base}>
        {content}
      </PressLink>
    );
  }
  return (
    <Pressable
      ref={ref}
      role="button"
      {...rest}
      disabled={off}
      aria-disabled={off || undefined}
      aria-busy={loading || undefined}
      style={base}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 50,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm + 4,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    transitionProperty: 'background-color, transform, opacity',
    transitionDuration: '160ms',
  } as ViewStyle,
  spread: { justifyContent: 'space-between' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  pressed: { transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.45 },
});
