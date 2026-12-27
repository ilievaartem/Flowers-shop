import { StyleSheet, View } from 'react-native';
import { colors, space } from '@/theme/tokens';
import { Chip } from '@/ui/Chip';
import { Text } from '@/ui/Text';
import { PRICE_BANDS, SORTS, priceBandNames, sortNames, type CatalogQuery } from '../filter';
import { COLOR_FAMILIES, OCCASIONS, occasionNames, type ColorFamily } from '../types';

const swatches: Record<ColorFamily, string> = {
  white: '#FFFFFF',
  pink: '#E79BB0',
  red: '#B3283C',
  yellow: '#F2C73D',
  orange: '#EC8A4B',
  purple: '#8B6BB1',
  green: '#6F8B5E',
};
const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

type Props = { query: CatalogQuery; onChange: (patch: Partial<CatalogQuery>) => void };

/** Radio groups here can be switched off again by pressing the chosen option. */
export function Filters({ query, onChange }: Props) {
  return (
    <View style={styles.stack}>
      <Group title="Color">
        {COLOR_FAMILIES.map((c) => {
          const on = query.colors.includes(c);
          return (
            <Chip
              key={c}
              label={capital(c)}
              swatch={swatches[c]}
              selected={on}
              onPress={() =>
                onChange({
                  colors: on ? query.colors.filter((x) => x !== c) : [...query.colors, c],
                })
              }
            />
          );
        })}
      </Group>
      <Group title="Occasion">
        {OCCASIONS.map((o) => (
          <Chip
            key={o}
            label={occasionNames[o]}
            selected={query.occasion === o}
            onPress={() => onChange({ occasion: query.occasion === o ? null : o })}
          />
        ))}
      </Group>
      <Group title="Price">
        {PRICE_BANDS.map((b) => (
          <Chip
            key={b}
            label={priceBandNames[b]}
            selected={query.price === b}
            onPress={() => onChange({ price: query.price === b ? null : b })}
          />
        ))}
      </Group>
      <Group title="Sort by" radio>
        {SORTS.map((s) => (
          <Chip
            key={s}
            kind="radio"
            label={sortNames[s]}
            selected={query.sort === s}
            onPress={() => onChange({ sort: s })}
          />
        ))}
      </Group>
    </View>
  );
}

function Group({
  title,
  radio,
  children,
}: {
  title: string;
  radio?: boolean;
  children: React.ReactNode;
}) {
  return (
    <View role={radio ? 'radiogroup' : 'group'} aria-label={title} style={styles.group}>
      <Text variant="label">{title}</Text>
      <View style={styles.chips}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space.lg },
  group: { gap: 12, paddingTop: space.md, borderTopWidth: 1, borderTopColor: colors.line },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
