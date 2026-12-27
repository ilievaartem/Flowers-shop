import { View } from 'react-native';
import { useBreakpoint } from '@/theme/useBreakpoint';
import { Grid } from '@/ui/Grid';
import { Skeleton } from '@/ui/Skeleton';
import type { Product } from '../types';
import { ProductTile } from './ProductTile';

type Props = { products: readonly Product[] | null; columns?: number; placeholders?: number };

/** `products === null` means still loading. */
export function ProductGrid({ products, columns, placeholders = 6 }: Props) {
  const { width, isCompact } = useBreakpoint();
  const count = columns ?? (width < 480 ? 2 : isCompact ? 3 : 4);
  const gap = isCompact ? 14 : 28;
  if (!products) {
    return (
      <View aria-busy aria-label="Loading flowers">
        <Grid columns={count} gap={gap} rowGap={isCompact ? 28 : 44}>
          {Array.from({ length: placeholders }, (_, i) => (
            <View key={i} style={{ gap: 12 }}>
              <Skeleton style={{ aspectRatio: 0.8 }} />
              <Skeleton width="70%" height={22} />
              <Skeleton width="45%" height={16} />
            </View>
          ))}
        </Grid>
      </View>
    );
  }
  return (
    <Grid columns={count} gap={gap} rowGap={isCompact ? 28 : 44}>
      {products.map((p, i) => (
        <ProductTile key={p.id} product={p} priority={i < count ? 'high' : undefined} />
      ))}
    </Grid>
  );
}
