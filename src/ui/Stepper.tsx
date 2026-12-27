import { StyleSheet, View } from 'react-native';
import { colors, radius } from '@/theme/tokens';
import { IconButton } from './IconButton';
import { Text } from './Text';

type Props = {
  /** What is being counted, for screen readers. */
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  small?: boolean;
};

export function Stepper({ label, value, onChange, min = 1, max = 20, small }: Props) {
  const size = small ? 34 : 44;
  return (
    <View style={styles.row} role="group" aria-label={`${label}, quantity`}>
      <IconButton
        icon={min === 0 && value === 1 ? 'x' : 'minus'}
        size={size}
        label={min === 0 && value === 1 ? `Remove ${label}` : `One fewer ${label}`}
        disabled={value <= min}
        onPress={() => onChange(value - 1)}
      />
      <Text variant="label" align="center" style={styles.value} aria-live="polite">
        {value}
      </Text>
      <IconButton
        icon="plus"
        size={size}
        label={`One more ${label}`}
        disabled={value >= max}
        onPress={() => onChange(value + 1)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.pill,
  },
  value: { minWidth: 24, fontVariant: ['tabular-nums'] },
});
