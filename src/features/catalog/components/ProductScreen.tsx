import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useCart } from '@/features/cart/store';
import { MAX_LINE_QUANTITY } from '@/features/cart/types';
import { FavoriteButton } from '@/features/favorites/FavoriteButton';
import { formatMoney } from '@/lib/money';
import { toast } from '@/lib/toast';
import { Page } from '@/shell/Page';
import { colors, space } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';
import { AnimatedMoney } from '@/ui/AnimatedMoney';
import { Button } from '@/ui/Button';
import { Choice } from '@/ui/Choice';
import { Container } from '@/ui/Container';
import { TextLink } from '@/ui/Link';
import { Message } from '@/ui/Message';
import { Photo } from '@/ui/Photo';
import { Detail } from '@/ui/Prose';
import { QueryError } from '@/ui/QueryError';
import { Skeleton } from '@/ui/Skeleton';
import { Stepper } from '@/ui/Stepper';
import { Text } from '@/ui/Text';
import { useProducts } from '../queries';
import { categoryNames, type Product } from '../types';
import { ProductGrid } from './ProductGrid';

/** Same kind first, then shared occasions, never something sold out. */
export function relatedTo(product: Product, all: readonly Product[], limit = 4): Product[] {
  const score = (p: Product) =>
    (p.category === product.category ? 3 : 0) +
    p.occasions.filter((o) => product.occasions.includes(o)).length +
    p.colors.filter((c) => product.colors.includes(c)).length;
  return all
    .filter((p) => p.id !== product.id && p.inStock)
    .sort((a, b) => score(b) - score(a) || b.popularity - a.popularity)
    .slice(0, limit);
}

export function ProductScreen({ slug }: { slug: string }) {
  const router = useRouter();
  const { data, isError, error, refetch } = useProducts();
  const product = data?.find((p) => p.slug === slug);

  if (isError) {
    return (
      <Page title="Flowers">
        <QueryError title="These flowers did not load" error={error} retry={() => void refetch()} />
      </Page>
    );
  }
  if (!data) {
    return (
      <Page title="Flowers">
        <Container style={styles.loading}>
          <Skeleton style={{ flexGrow: 1, flexBasis: 340, aspectRatio: 0.9 }} />
          <View style={{ flexGrow: 1, flexBasis: 300, gap: space.md }}>
            <Skeleton width="70%" height={54} />
            <Skeleton height={24} />
            <Skeleton height={160} />
          </View>
        </Container>
      </Page>
    );
  }
  if (!product) {
    return (
      <Page title="Not found">
        <Message
          title="We do not sell this one any more"
          body="Its season may have passed. There is plenty else in the shop."
        >
          <Button label="See all flowers" onPress={() => router.replace('/shop')} />
        </Message>
      </Page>
    );
  }
  return <Loaded key={product.id} product={product} all={data} />;
}

function Loaded({ product, all }: { product: Product; all: readonly Product[] }) {
  const { isCompact, isWide } = useBreakpoint();
  const router = useRouter();
  const addProduct = useCart((s) => s.addProduct);
  const [variantId, setVariantId] = useState(product.variants[0]!.id);
  const [quantity, setQuantity] = useState(1);
  const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0]!;

  const add = () => {
    addProduct(product.id, variant.id, quantity);
    toast(`${product.name} is in your bag`, {
      action: { label: 'View bag', onPress: () => router.push('/bag') },
    });
  };

  return (
    <Page title={product.name} description={product.description}>
      <Container style={[styles.columns, isCompact && styles.stack]}>
        <View style={isCompact ? undefined : styles.media}>
          <Photo
            name={product.image}
            alt={`${product.name}: ${product.contains.join(', ')}`}
            aspect={isCompact ? 1 : 0.88}
            priority="high"
          />
        </View>
        <View style={[styles.info, isWide && styles.infoWide]}>
          <View style={styles.head}>
            <TextLink
              href={{ pathname: '/shop', params: { category: product.category } }}
              style={styles.crumb}
            >
              {categoryNames[product.category]}
            </TextLink>
            <View style={styles.titleRow}>
              <Text variant="title" level={1} style={styles.title}>
                {product.name}
              </Text>
              <FavoriteButton productId={product.id} name={product.name} />
            </View>
            <Text variant="latin" color="inkSoft">
              {product.latin}
            </Text>
          </View>
          <Text variant="lead">{product.description}</Text>

          {product.variants.length > 1 ? (
            <View role="radiogroup" aria-label="Size" style={styles.sizes}>
              {product.variants.map((v) => (
                <Choice
                  key={v.id}
                  title={v.label}
                  detail={v.detail || undefined}
                  trailing={formatMoney(v.priceCents)}
                  selected={v.id === variant.id}
                  onPress={() => setVariantId(v.id)}
                />
              ))}
            </View>
          ) : null}

          {product.inStock ? (
            <View style={styles.buy}>
              <Stepper
                label={product.name}
                value={quantity}
                max={MAX_LINE_QUANTITY}
                onChange={setQuantity}
              />
              <Button
                label="Add to bag"
                onPress={add}
                style={styles.add}
                trailing={
                  <AnimatedMoney
                    variant="label"
                    color="onInk"
                    cents={variant.priceCents * quantity}
                  />
                }
              />
            </View>
          ) : (
            <View style={styles.soldOut}>
              <Button label="Sold out" disabled />
              <Text variant="small" color="inkSoft">
                Save it to your favorites and check back next week.
              </Text>
            </View>
          )}

          <View style={styles.details}>
            <Detail title="What is in it">{product.contains}</Detail>
            <Detail title="Looking after it">{product.care}</Detail>
            <Detail title="Delivery">
              Order before 3 pm for the next day, Monday to Saturday. Standard delivery is $9, and
              free from $120.
            </Detail>
          </View>
        </View>
      </Container>

      <Container style={styles.related}>
        <Text variant="heading" level={2}>
          You might also like
        </Text>
        <ProductGrid products={relatedTo(product, all)} />
      </Container>
    </Page>
  );
}

const styles = StyleSheet.create({
  loading: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xl, paddingTop: space.xl },
  columns: { flexDirection: 'row', gap: space.xxl, paddingTop: space.xl },
  stack: { flexDirection: 'column', gap: space.lg, paddingTop: space.md },
  media: { flex: 1.15 },
  info: { flex: 1, gap: space.lg },
  infoWide: { paddingTop: space.lg, paddingRight: space.xl },
  head: { gap: 6 },
  crumb: { color: colors.inkSoft, alignSelf: 'flex-start' },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  title: { flex: 1 },
  sizes: { gap: 10 },
  buy: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, alignItems: 'center' },
  add: { flexGrow: 1, minWidth: 220 },
  soldOut: { gap: 10 },
  details: { gap: space.lg, paddingTop: space.lg, borderTopWidth: 1, borderTopColor: colors.line },
  related: { paddingTop: space.xxxl, gap: space.xl },
});
