import { PressLink } from '@/ui/PressLink';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { FavoriteButton } from '@/features/favorites/FavoriteButton';
import { formatMoney } from '@/lib/money';
import { colors, radius, space } from '@/theme/tokens';
import { Photo } from '@/ui/Photo';
import { Text } from '@/ui/Text';
import { fromPrice } from '../filter';
import type { Product } from '../types';

type Props = { product: Product; aspect?: number; priority?: 'high' };

export function ProductTile({ product, aspect = 0.8, priority }: Props) {
  const [hovered, setHovered] = useState(false);
  const { name, slug, tagline, image, inStock, isNew } = product;
  const price = formatMoney(fromPrice(product));
  const badge = !inStock ? 'Sold out' : isNew ? 'New' : null;
  return (
    <View>
      <PressLink
        href={{ pathname: '/flowers/[slug]', params: { slug } }}

        aria-label={`${name}. ${tagline}. ${product.variants.length > 1 ? 'From ' : ''}${price}${inStock ? '' : '. Sold out'}`}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        style={styles.link}
      >
        <Photo name={image} alt="" aspect={aspect} zoomed={hovered} priority={priority} />
        <View style={styles.text}>
          <View style={styles.row}>
            <Text variant="subheading" style={styles.name}>
              {name}
            </Text>
            <Text variant="label" style={styles.price}>
              {price}
            </Text>
          </View>
          <Text variant="small" color="inkSoft">
            {tagline}
          </Text>
        </View>
      </PressLink>
      {badge ? (
        <View style={styles.badge}>
          <Text variant="small">{badge}</Text>
        </View>
      ) : null}
      <FavoriteButton productId={product.id} name={name} filled style={styles.heart} />
    </View>
  );
}

const styles = StyleSheet.create({
  link: { gap: 14 },
  text: { gap: 3 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: space.md,
    alignItems: 'baseline',
  },
  name: { flexShrink: 1 },
  price: { fontVariant: ['tabular-nums'] },
  heart: { position: 'absolute', top: 10, right: 10 },
  badge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 4,
    pointerEvents: 'none',
  },
});
