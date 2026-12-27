import { useRouter } from 'expo-router';
import { useSession } from '@/features/auth/store';
import { ProductGrid } from '@/features/catalog/components/ProductGrid';
import { useProducts } from '@/features/catalog/queries';
import { Page } from '@/shell/Page';
import { space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Container } from '@/ui/Container';
import { Message } from '@/ui/Message';
import { QueryError } from '@/ui/QueryError';
import { Text } from '@/ui/Text';
import { useFavorites } from './store';

export function FavoritesScreen() {
  const router = useRouter();
  const ids = useFavorites((s) => s.ids);
  const ready = useSession((s) => s.ready);
  const { data, isError, error, refetch } = useProducts();
  const saved = ready && data ? ids.flatMap((id) => data.find((p) => p.id === id) ?? []) : null;
  return (
    <Page title="Favorites">
      <Container style={{ paddingTop: space.xl, gap: space.xl }}>
        <Text variant="title" level={1}>
          Favorites
        </Text>
        {isError ? (
          <QueryError
            title="Your favorites did not load"
            error={error}
            retry={() => void refetch()}
          />
        ) : saved?.length === 0 ? (
          <Message
            title="Keep the ones you love here"
            body="Press the heart on any flowers and they will wait for you."
          >
            <Button label="Browse the shop" onPress={() => router.push('/shop')} />
          </Message>
        ) : (
          <ProductGrid products={saved} placeholders={4} />
        )}
      </Container>
    </Page>
  );
}
