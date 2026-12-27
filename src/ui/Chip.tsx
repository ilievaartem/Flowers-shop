import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, space } from '@/theme/tokens';
import type { Interaction } from './interaction';
import { Text } from './Text';

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** "radio" when exactly one of the group is on, "checkbox" when several can be. */
  kind?: 'radio' | 'checkbox';
  swatch?: string;
};

export function Chip({ label, selected, onPress, kind = 'checkbox', swatch }: Props) {
  return (
    <Pressable
      role={kind}
      aria-checked={selected}
      aria-label={label}
      onPress={onPress}
      style={(state) => [
        styles.chip,
        (state as Interaction).hovered && !selected && styles.hovered,
        selected && styles.selected,
      ]}
    >
      {swatch ? <View style={[styles.swatch, { backgroundColor: swatch }]} /> : null}
      <Text variant="small" color={selected ? 'onInk' : 'ink'}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(44, 28, 43, 0.18)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  hovered: { borderColor: colors.inkSoft },
  selected: { backgroundColor: colors.ink, borderColor: colors.ink },
  swatch: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(44,28,43,.15)',
  },
});
