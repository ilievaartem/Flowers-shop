import { Pressable, StyleSheet, View } from 'react-native';
import { formatMoney } from '@/lib/money';
import { colors, radius } from '@/theme/tokens';
import { Text } from '@/ui/Text';
import { RIBBONS, WRAPS } from '../catalog';
import { useBuilder, useDesign } from '../store';

/** Paper and ribbon. */
export function Finish() {
  const { wrap, ribbon } = useDesign();
  const setWrap = useBuilder((s) => s.setWrap);
  const setRibbon = useBuilder((s) => s.setRibbon);
  return (
    <View style={styles.stack}>
      <Swatches title="Wrapping">
        {WRAPS.map((w) => (
          <Swatch
            key={w.id}
            name={w.name}
            priceCents={w.priceCents}
            selected={wrap === w.id}
            onPress={() => setWrap(w.id)}
          >
            {w.id === 'none' ? (
              <View style={styles.bare}>
                <View style={styles.slash} />
              </View>
            ) : (
              <View style={[styles.paper, { backgroundColor: w.colors.outer }]}>
                <View style={[styles.fold, { backgroundColor: w.colors.inner }]} />
              </View>
            )}
          </Swatch>
        ))}
      </Swatches>
      <Swatches title="Ribbon">
        {RIBBONS.map((r) => (
          <Swatch
            key={r.id}
            name={r.name}
            priceCents={r.priceCents}
            selected={ribbon === r.id}
            onPress={() => setRibbon(r.id)}
          >
            <View style={[styles.paper, { backgroundColor: r.color }]}>
              <View style={[styles.band, { backgroundColor: r.dark }]} />
            </View>
          </Swatch>
        ))}
      </Swatches>
    </View>
  );
}

function Swatches({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <Text variant="subheading" level={2}>
        {title}
      </Text>
      <View role="radiogroup" aria-label={title} style={styles.row}>
        {children}
      </View>
    </View>
  );
}

type SwatchProps = {
  name: string;
  priceCents: number;
  selected: boolean;
  onPress: () => void;
  children: React.ReactNode;
};

function Swatch({ name, priceCents, selected, onPress, children }: SwatchProps) {
  const price = priceCents === 0 ? 'Free' : formatMoney(priceCents);
  return (
    <Pressable
      role="radio"
      aria-checked={selected}
      aria-label={`${name}, ${price}`}
      onPress={onPress}
      style={styles.item}
    >
      <View style={[styles.ring, selected && styles.ringOn]}>{children}</View>
      <Text variant="small" align="center" numberOfLines={1}>
        {name}
      </Text>
      <Text variant="small" color="inkSoft" align="center">
        {price}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 24 },
  row: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  item: { width: '33.33%', alignItems: 'center' },
  ring: {
    padding: 4,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: 'transparent',
    marginBottom: 4,
  },
  ringOn: { borderColor: colors.ink },
  paper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(44,28,43,0.12)',
  },
  fold: {
    position: 'absolute',
    width: 60,
    height: 60,
    left: 14,
    top: 14,
    transform: [{ rotate: '24deg' }],
  },
  band: { position: 'absolute', left: 0, right: 0, top: 17, height: 7, opacity: 0.55 },
  bare: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.inkFaint,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  slash: {
    width: 60,
    height: 1,
    backgroundColor: colors.inkFaint,
    transform: [{ rotate: '-45deg' }],
  },
});
