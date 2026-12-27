import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { useBuilder } from '@/features/builder/store';
import { FREE_DELIVERY_FROM_CENTS } from '@/features/checkout/delivery';
import { formatMoney } from '@/lib/money';
import { toast } from '@/lib/toast';
import { Page } from '@/shell/Page';
import { colors, radius, space } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';
import { Button } from '@/ui/Button';
import { Container } from '@/ui/Container';
import { TextLink } from '@/ui/Link';
import { Message } from '@/ui/Message';
import { QueryError } from '@/ui/QueryError';
import { Skeleton } from '@/ui/Skeleton';
import { Stepper } from '@/ui/Stepper';
import { Text } from '@/ui/Text';
import { TextButton } from '@/ui/TextButton';
import type { PricedCart, PricedLine } from '../pricing';
import { useCart } from '../store';
import { MAX_LINE_QUANTITY, type CartLine } from '../types';
import { usePricedCart } from '../usePricedCart';
import { LineImage } from './LineImage';
import { Summary } from './Summary';

function removeWithUndo(line: CartLine, title: string) {
  const index = useCart.getState().lines.findIndex((l) => l.id === line.id);
  useCart.getState().remove(line.id);
  toast(`${title} removed`, {
    action: { label: 'Undo', onPress: () => useCart.getState().restore(line, index) },
  });
}

export function BagScreen() {
  const router = useRouter();
  const { cart, error, refetch } = usePricedCart();
  const empty = cart !== null && cart.lines.length === 0 && cart.unavailable.length === 0;

  return (
    <Page title="Your bag">
      <Container style={styles.page}>
        <Text variant="title" level={1}>
          Your bag
        </Text>
        {error ? (
          <QueryError title="Your bag did not load" error={error} retry={refetch} />
        ) : cart === null ? (
          <View style={{ gap: space.lg }} aria-busy aria-label="Loading your bag">
            <Skeleton height={130} />
            <Skeleton height={130} />
          </View>
        ) : empty ? (
          <Message
            title="Nothing in it yet"
            body="Pick something from the shop, or build a bouquet stem by stem."
          >
            <Button label="Browse the shop" onPress={() => router.push('/shop')} />
            <Button
              tone="secondary"
              label="Make a bouquet"
              onPress={() => router.push('/builder')}
            />
          </Message>
        ) : (
          <Filled cart={cart} />
        )}
      </Container>
    </Page>
  );
}

function Filled({ cart }: { cart: PricedCart }) {
  const { isCompact } = useBreakpoint();
  const router = useRouter();
  const away = FREE_DELIVERY_FROM_CENTS - cart.subtotalCents;
  return (
    <View style={isCompact ? styles.stack : styles.columns}>
      <View style={styles.lines} role="list">
        {cart.unavailable.map((line) => (
          <View key={line.id} role="listitem" style={styles.gone}>
            <Text style={{ flex: 1 }}>
              {line.type === 'bouquet'
                ? `${line.design.name} uses a stem`
                : 'One of your items is something'}{' '}
              we no longer have.
            </Text>
            <Button
              tone="quiet"
              label="Remove"
              onPress={() => useCart.getState().remove(line.id)}
            />
          </View>
        ))}
        {cart.lines.map((l) => (
          <Animated.View key={l.line.id} layout={LinearTransition.duration(220)}>
            <Line priced={l} />
          </Animated.View>
        ))}
      </View>
      <View style={[styles.summary, !isCompact && styles.summaryWide]}>
        <Summary subtotalCents={cart.subtotalCents} deliveryCents={null}>
          <Text variant="small" color="inkSoft">
            {away > 0
              ? `Add ${formatMoney(away)} more for free standard delivery.`
              : 'Standard delivery is free on this order.'}
          </Text>
          <Button
            label="Check out"
            disabled={cart.unavailable.length > 0 || cart.lines.length === 0}
            onPress={() => router.push('/checkout')}
            style={{ marginTop: space.sm }}
          />
        </Summary>
      </View>
    </View>
  );
}

function Line({ priced }: { priced: PricedLine }) {
  const { isCompact } = useBreakpoint();
  const router = useRouter();
  const { line, title, detail, image, slug, totalCents } = priced;
  const setQuantity = useCart((s) => s.setQuantity);
  const edit = () => {
    if (line.type !== 'bouquet') return;
    useBuilder.getState().load(line.design, { cartLineId: line.id });
    router.push('/builder');
  };
  return (
    <View role="listitem" aria-label={title} style={styles.line}>
      <LineImage
        image={image}
        design={line.type === 'bouquet' ? line.design : null}
        width={isCompact ? 88 : 116}
      />
      <View style={styles.lineBody}>
        <View style={styles.lineTop}>
          <View style={styles.lineText}>
            {slug ? (
              <TextLink href={{ pathname: '/shop/[slug]', params: { slug } }} style={styles.noLine}>
                <Text variant="subheading">{title}</Text>
              </TextLink>
            ) : (
              <Text variant="subheading">{title}</Text>
            )}
            <Text variant="small" color="inkSoft">
              {detail}
            </Text>
            {line.type === 'bouquet' && line.design.note ? (
              <Text variant="latin" color="inkSoft" numberOfLines={2}>
                “{line.design.note}”
              </Text>
            ) : null}
          </View>
          <Text variant="label" style={styles.price}>
            {formatMoney(totalCents)}
          </Text>
        </View>
        <View style={styles.actions}>
          <Stepper
            small
            label={title}
            value={line.quantity}
            max={MAX_LINE_QUANTITY}
            onChange={(q) => setQuantity(line.id, q)}
          />
          {line.type === 'bouquet' ? <TextButton label="Edit bouquet" onPress={edit} /> : null}
          <TextButton
            label="Remove"
            aria-label={`Remove ${title}`}
            onPress={() => removeWithUndo(line, title)}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingTop: space.xl, gap: space.xl },
  columns: { flexDirection: 'row', gap: space.xxl, alignItems: 'flex-start' },
  stack: { gap: space.xl },
  lines: { flex: 1 },
  line: {
    flexDirection: 'row',
    gap: space.md,
    paddingVertical: space.lg,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  lineBody: { flex: 1, minWidth: 0, justifyContent: 'space-between', gap: space.md },
  lineTop: { flexDirection: 'row', gap: space.md, justifyContent: 'space-between' },
  lineText: { flex: 1, minWidth: 0, gap: 2 },
  noLine: { textDecorationLine: 'none' },
  price: { fontVariant: ['tabular-nums'] },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.md },
  summary: { gap: space.md },
  summaryWide: {
    width: 380,
    padding: space.lg,
    backgroundColor: colors.mist,
    borderRadius: radius.lg,
  },
  gone: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    marginBottom: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.dangerSoft,
  },
});
