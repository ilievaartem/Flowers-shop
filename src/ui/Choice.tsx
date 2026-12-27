import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, space } from '@/theme/tokens';
import type { Interaction } from './interaction';
import { Text } from './Text';

type Props = {
  title: string;
  detail?: string;
  selected: boolean;
  onPress: () => void;
  trailing?: ReactNode;
};

/** A full-width radio row. Wrap a set of them in `<View role="radiogroup">`. */
export function Choice({ title, detail, selected, onPress, trailing }: Props) {
  return (
    <Pressable
      role="radio"
      aria-checked={selected}
      aria-label={detail ? `${title}. ${detail}` : title}
      onPress={onPress}
      style={(state) => [
        styles.row,
        (state as Interaction).hovered && styles.hovered,
        selected && styles.selected,
      ]}
    >
      <View style={[styles.dot, selected && styles.dotOn]} />
      <View style={styles.text}>
        <Text variant="label">{title}</Text>
        {detail ? (
          <Text variant="small" color="inkSoft">
            {detail}
          </Text>
        ) : null}
      </View>
      {typeof trailing === 'string' ? <Text variant="label">{trailing}</Text> : trailing}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  hovered: { borderColor: colors.inkSoft },
  selected: { borderColor: colors.ink, boxShadow: `inset 0 0 0 1px ${colors.ink}` },
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: colors.inkFaint },
  dotOn: { borderWidth: 5.5, borderColor: colors.ink },
  text: { flex: 1, gap: 2 },
});
