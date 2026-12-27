import { PressLink } from '@/ui/PressLink';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { OCCASIONS, occasionNames, type Occasion } from '@/features/catalog/types';
import { colors, space } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';
import { Container } from '@/ui/Container';
import { Icon } from '@/ui/Icon';
import { Photo } from '@/ui/Photo';
import { Text } from '@/ui/Text';

const pictures: Record<Occasion, { name: string; alt: string }> = {
  birthday: { name: 'market-tulips', alt: 'Tulips in every color' },
  love: { name: 'glass-roses', alt: 'Roses in a glass vase' },
  thanks: { name: 'jam-jar-meadow', alt: 'Meadow flowers in a jam jar' },
  sympathy: { name: 'white-night', alt: 'Cream flowers with pale foliage' },
  home: { name: 'peony-field', alt: 'Peonies growing in a field' },
};

export function Occasions() {
  const { isCompact } = useBreakpoint();
  const [shown, setShown] = useState<Occasion>('birthday');
  return (
    <Container style={[styles.row, isCompact && styles.stack]}>
      {isCompact ? null : (
        <View style={styles.picture}>
          <Photo key={shown} {...pictures[shown]} aspect={0.92} />
        </View>
      )}
      <View style={[styles.list, !isCompact && { flex: 1 }]}>
        <Text variant="lead" level={2} color="inkSoft">
          Who are they for?
        </Text>
        <View role="list">
          {OCCASIONS.map((o) => (
            <View key={o} role="listitem">
              <PressLink
                href={{ pathname: '/shop', params: { occasion: o } }}
                onHoverIn={() => setShown(o)}
                onFocus={() => setShown(o)}
              >
                <View style={styles.item}>
                  <Text variant="title" color={!isCompact && o !== shown ? 'inkFaint' : 'ink'}>
                    {occasionNames[o]}
                  </Text>
                  {isCompact || o === shown ? (
                    <Icon name="arrow-right" size={isCompact ? 22 : 30} />
                  ) : null}
                </View>
              </PressLink>
            </View>
          ))}
        </View>
      </View>
    </Container>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.xxl, alignItems: 'center', paddingVertical: space.xxxl },
  stack: { flexDirection: 'column', alignItems: 'stretch', paddingVertical: space.xxl },
  picture: { flex: 0.8 },
  list: { gap: space.md },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
});
