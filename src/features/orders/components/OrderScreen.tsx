import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useBuilder } from '@/features/builder/store';
import { LineImage } from '@/features/cart/components/LineImage';
import { Summary } from '@/features/cart/components/Summary';
import { deliveryOption, formatDate } from '@/features/checkout/delivery';
import { createId } from '@/lib/id';
import { formatMoney } from '@/lib/money';
import { firstParam, useUrlParams } from '@/lib/useUrlParams';
import { Page } from '@/shell/Page';
import { colors, radius, space } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';
import { Button } from '@/ui/Button';
import { Container } from '@/ui/Container';
import { Message } from '@/ui/Message';
import { Detail } from '@/ui/Prose';
import { QueryError } from '@/ui/QueryError';
import { Skeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import { TextButton } from '@/ui/TextButton';
import { useOrder } from '../queries';
import { statusNames, type Order, type OrderStatus } from '../types';

export function OrderScreen() {
  const router = useRouter();
  const params = useUrlParams();
  const { order, data, isError, error, refetch } = useOrder(firstParam(params.id) ?? '');
  return (
    <Page title={order ? `Order ${order.number}` : 'Order'}>
      <Container maxWidth={1080} style={{ paddingTop: space.xl, gap: space.xl }}>
        {isError ? (
          <QueryError title="This order did not load" error={error} retry={() => void refetch()} />
        ) : !data ? (
          <View style={{ gap: space.lg }} aria-busy aria-label="Loading your order">
            <Skeleton width="60%" height={54} />
            <Skeleton height={240} />
          </View>
        ) : !order ? (
          <Message
            title="We cannot find that order"
            body="It may belong to another account or have been placed on another device."
          >
            <Button label="See your orders" onPress={() => router.replace('/orders')} />
          </Message>
        ) : (
          <Loaded order={order} justPlaced={firstParam(params.placed) === '1'} />
        )}
      </Container>
    </Page>
  );
}

const STEPS: OrderStatus[] = ['received', 'arranging', 'on-the-way', 'delivered'];

function Loaded({ order, justPlaced }: { order: Order; justPlaced: boolean }) {
  const { isCompact } = useBreakpoint();
  const router = useRouter();
  const { delivery } = order;
  const pickup = delivery.method === 'pickup';
  const when = `${formatDate(delivery.date)}, ${delivery.slot.replace('-', ' to ')}`;
  const step = STEPS.indexOf(order.status);

  return (
    <>
      <Animated.View
        entering={justPlaced ? FadeInDown.duration(420) : undefined}
        style={{ gap: 10 }}
      >
        <Text variant="title" level={1} role="heading">
          {justPlaced ? 'Thank you. We have your order.' : `Order ${order.number}`}
        </Text>
        <Text variant="lead" color="inkSoft">
          {pickup ? 'Ready to collect' : 'Arriving'} {when}
          {justPlaced ? `. Your order number is ${order.number}.` : '.'}
        </Text>
      </Animated.View>

      {order.status === 'cancelled' ? (
        <Text color="danger">This order was cancelled.</Text>
      ) : (
        <View
          role="img"
          aria-label={`Status: ${statusNames[order.status]}`}
          style={[styles.steps, isCompact && { gap: 6 }]}
        >
          {STEPS.map((s, i) => (
            <View key={s} style={styles.step}>
              <View style={[styles.track, i <= step && styles.trackOn]} />
              <Text variant="small" color={i <= step ? 'ink' : 'inkFaint'}>
                {pickup && s === 'on-the-way'
                  ? 'Ready'
                  : pickup && s === 'delivered'
                    ? 'Collected'
                    : statusNames[s]}
              </Text>
            </View>
          ))}
        </View>
      )}

      <View style={isCompact ? { gap: space.xl } : styles.columns}>
        <View style={{ flex: 1.4 }}>
          {order.lines.map((l, i) => (
            <View key={i} style={styles.line}>
              <LineImage image={l.image} design={l.design} width={84} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="subheading">{l.title}</Text>
                <Text variant="small" color="inkSoft">
                  {l.quantity > 1 ? `${l.quantity} × ` : ''}
                  {l.detail}
                </Text>
                {l.design ? (
                  <View style={{ alignSelf: 'flex-start' }}>
                    <TextButton
                      small
                      label="Make this bouquet again"
                      onPress={() => {
                        const design = l.design!;
                        useBuilder.getState().load({
                          ...design,
                          items: design.items.map((item) => ({ ...item, id: createId() })),
                        });
                        router.push('/builder');
                      }}
                    />
                  </View>
                ) : null}
              </View>
              <Text variant="label">{formatMoney(l.unitCents * l.quantity)}</Text>
            </View>
          ))}
          <View style={styles.summary}>
            <Summary subtotalCents={order.subtotalCents} deliveryCents={order.deliveryCents} />
          </View>
        </View>
        <View style={{ flex: 1, gap: space.lg }}>
          <Detail title={pickup ? 'Collect from' : 'Delivering to'}>
            {pickup
              ? ['The studio', '14 Orchard Row']
              : [delivery.recipientName, delivery.street, `${delivery.city} ${delivery.postcode}`]}
          </Detail>
          <Detail title="How">
            {[
              deliveryOption(delivery.method).name,
              delivery.payment === 'card-on-delivery'
                ? 'Pay by card at the door'
                : 'Pay in cash at the door',
            ].map((t) => (pickup ? t.replace('at the door', 'at the studio') : t))}
          </Detail>
          {delivery.cardMessage ? (
            <Detail title="On the card">{delivery.cardMessage}</Detail>
          ) : null}
          <Button tone="secondary" label="See all orders" onPress={() => router.push('/orders')} />
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  steps: { flexDirection: 'row', gap: space.md },
  step: { flex: 1, gap: 8 },
  track: { height: 3, borderRadius: radius.pill, backgroundColor: colors.line },
  trackOn: { backgroundColor: colors.leaf },
  columns: { flexDirection: 'row', gap: space.xxl },
  line: {
    flexDirection: 'row',
    gap: space.md,
    paddingVertical: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  summary: { paddingTop: space.md, borderTopWidth: 1, borderTopColor: colors.line },
});
