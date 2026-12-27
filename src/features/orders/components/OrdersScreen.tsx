import { PressLink } from '@/ui/PressLink';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSession } from '@/features/auth/store';
import { LineImage } from '@/features/cart/components/LineImage';
import { formatDate } from '@/features/checkout/delivery';
import { formatMoney } from '@/lib/money';
import { Page } from '@/shell/Page';
import { colors, space } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';
import { Button } from '@/ui/Button';
import { Container } from '@/ui/Container';
import { Icon } from '@/ui/Icon';
import type { Interaction } from '@/ui/interaction';
import { Message } from '@/ui/Message';
import { QueryError } from '@/ui/QueryError';
import { Skeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import { useOrders } from '../queries';
import { statusNames, type Order } from '../types';

export function OrdersScreen() {
  const router = useRouter();
  const signedIn = useSession((s) => s.user !== null);
  const { data, isError, error, refetch } = useOrders();
  return (
    <Page title="Orders">
      <Container maxWidth={920} style={{ paddingTop: space.xl, gap: space.lg }}>
        <Text variant="title" level={1}>
          Orders
        </Text>
        {data && data.length > 0 && !signedIn ? (
          <Text color="inkSoft">These are the guest orders placed on this device.</Text>
        ) : null}
        {isError ? (
          <QueryError title="Your orders did not load" error={error} retry={() => void refetch()} />
        ) : !data ? (
          <View style={{ gap: space.md }} aria-busy aria-label="Loading your orders">
            <Skeleton height={110} />
            <Skeleton height={110} />
          </View>
        ) : data.length === 0 ? (
          <Message
            title="No orders yet"
            body={
              signedIn
                ? 'When you send flowers, you can follow them here.'
                : 'Orders placed on this device show up here. Sign in to see the ones on your account.'
            }
          >
            <Button label="Browse the shop" onPress={() => router.push('/shop')} />
            {signedIn ? null : (
              <Button
                tone="secondary"
                label="Sign in"
                onPress={() => router.push('/sign-in?next=/orders')}
              />
            )}
          </Message>
        ) : (
          <View role="list">
            {data.map((o) => (
              <OrderRow key={o.id} order={o} />
            ))}
          </View>
        )}
      </Container>
    </Page>
  );
}

function OrderRow({ order }: { order: Order }) {
  const { isCompact } = useBreakpoint();
  return (
    <View role="listitem">
      <PressLink href={{ pathname: '/order', params: { id: order.id } }}>
        {(state) => (
          <View style={styles.row}>
            <View style={styles.images}>
              {order.lines.slice(0, isCompact ? 1 : 3).map((l, i) => (
                <LineImage key={i} image={l.image} design={l.design} width={64} />
              ))}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="subheading" style={(state as Interaction).hovered && styles.hovered}>
                {formatDate(order.delivery.date)}
              </Text>
              <Text variant="small" color="inkSoft" numberOfLines={1}>
                {order.lines.map((l) => l.title).join(', ')}
              </Text>
              <Text variant="small">
                {statusNames[order.status]}, {formatMoney(order.totalCents)}
              </Text>
            </View>
            <Icon name="chevron-right" />
          </View>
        )}
      </PressLink>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    paddingVertical: space.md + 4,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  images: { flexDirection: 'row', gap: 8 },
  hovered: { textDecorationLine: 'underline' },
});
