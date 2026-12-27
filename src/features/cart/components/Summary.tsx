import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { formatMoney } from '@/lib/money';
import { colors, space } from '@/theme/tokens';
import { AnimatedMoney } from '@/ui/AnimatedMoney';
import { Text } from '@/ui/Text';

export function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text color="inkSoft">{label}</Text>
      <Text style={styles.figure}>{value}</Text>
    </View>
  );
}

type Props = {
  subtotalCents: number;
  /** Null before a delivery method has been chosen. */
  deliveryCents: number | null;
  children?: ReactNode;
};

export function Summary({ subtotalCents, deliveryCents, children }: Props) {
  return (
    <View style={styles.box}>
      <SummaryRow label="Flowers" value={formatMoney(subtotalCents)} />
      <SummaryRow
        label="Delivery"
        value={
          deliveryCents === null
            ? 'Chosen at checkout'
            : deliveryCents === 0
              ? 'Free'
              : formatMoney(deliveryCents)
        }
      />
      <View style={[styles.row, styles.total]}>
        <Text variant="subheading">Total</Text>
        <AnimatedMoney variant="subheading" cents={subtotalCents + (deliveryCents ?? 0)} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  figure: { fontVariant: ['tabular-nums'] },
  total: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: space.md, marginTop: 4 },
});
