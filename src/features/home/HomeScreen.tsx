import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { ProductGrid } from '@/features/catalog/components/ProductGrid';
import { emptyQuery, queryCatalog } from '@/features/catalog/filter';
import { useProducts } from '@/features/catalog/queries';
import { Page } from '@/shell/Page';
import { space } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';
import { Button } from '@/ui/Button';
import { Container } from '@/ui/Container';
import { TextLink } from '@/ui/Link';
import { Photo } from '@/ui/Photo';
import { QueryError } from '@/ui/QueryError';
import { Text } from '@/ui/Text';
import { BuilderPitch } from './BuilderPitch';
import { HeroStems } from './HeroStems';
import { Occasions } from './Occasions';

export function HomeScreen() {
  const { isCompact } = useBreakpoint();
  const router = useRouter();
  const products = useProducts();
  const loved = products.data
    ? queryCatalog(products.data, { ...emptyQuery, category: 'bouquets' }).slice(
        0,
        isCompact ? 6 : 8,
      )
    : null;

  return (
    <Page
      title="Anthology"
      description="Seasonal bouquets, single varieties and plants, or build your own bouquet stem by stem."
    >
      <Container
        style={{ paddingTop: isCompact ? space.lg : space.xl, gap: isCompact ? space.lg : 0 }}
      >
        <View style={[styles.hero, isCompact && styles.stack]}>
          <Text variant="hero" level={1} style={styles.headline}>
            Flowers, stem by stem
          </Text>
          <View style={[styles.aside, isCompact && styles.asideCompact]}>
            <Text variant={isCompact ? 'body' : 'lead'}>
              Pick one to start your own bouquet, or take one we have already tied.
            </Text>
            <Button
              label="Shop bouquets"
              onPress={() => router.push('/shop')}
              style={styles.start}
            />
          </View>
        </View>
        <HeroStems />
      </Container>

      <Container style={{ paddingVertical: isCompact ? space.xxl : space.xxxl, gap: space.xl }}>
        <View style={styles.sectionHead}>
          <Text variant="title" level={2}>
            Tied this week
          </Text>
          <TextLink href="/shop">See everything</TextLink>
        </View>
        {products.isError ? (
          <QueryError
            title="The bouquets did not load"
            error={products.error}
            retry={() => void products.refetch()}
          />
        ) : (
          <ProductGrid products={loved} placeholders={4} />
        )}
      </Container>

      <BuilderPitch />
      <Occasions />

      <Container style={[styles.studio, isCompact && styles.stack]}>
        <View style={isCompact ? undefined : { flex: 1.3 }}>
          <Photo
            name="studio-bench"
            alt="A florist's bench covered in cut flowers"
            aspect={isCompact ? 1.3 : 1.45}
          />
        </View>
        <View style={styles.facts}>
          <Text variant="heading" level={2}>
            From our bench by three, at the door tomorrow
          </Text>
          <Text color="inkSoft">
            Every bouquet is tied the morning it leaves. Order before 3 pm and it goes out the next
            day, Monday to Saturday, by bicycle courier.
          </Text>
          <Text color="inkSoft">
            Standard delivery is $9, and free from $120. You can also collect from the studio at 14
            Orchard Row.
          </Text>
        </View>
      </Container>
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: space.xl,
  },
  stack: { flexDirection: 'column', alignItems: 'stretch', gap: space.lg },
  headline: { flexShrink: 1, maxWidth: 820 },
  aside: { width: 320, gap: space.md, paddingBottom: 8 },
  asideCompact: { width: '100%' },
  start: { alignSelf: 'flex-start' },
  sectionHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: space.md,
  },
  studio: { flexDirection: 'row', alignItems: 'center', gap: space.xxl, paddingBottom: space.xxl },
  facts: { flex: 1, gap: space.md },
});
