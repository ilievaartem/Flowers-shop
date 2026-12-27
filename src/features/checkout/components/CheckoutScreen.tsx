import { useRouter } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View, type TextInput } from 'react-native';
import { useSession } from '@/features/auth/store';
import type { User } from '@/features/auth/repository';
import { LineImage } from '@/features/cart/components/LineImage';
import { Summary } from '@/features/cart/components/Summary';
import type { PricedCart } from '@/features/cart/pricing';
import { useCart } from '@/features/cart/store';
import { usePricedCart } from '@/features/cart/usePricedCart';
import { useProducts, useStems } from '@/features/catalog/queries';
import { usePlaceOrder } from '@/features/orders/queries';
import { messageOf } from '@/lib/errors';
import { createId } from '@/lib/id';
import { formatMoney } from '@/lib/money';
import { Page } from '@/shell/Page';
import { colors, radius, space } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { Choice } from '@/ui/Choice';
import { Container } from '@/ui/Container';
import { Field } from '@/ui/Field';
import { TextLink } from '@/ui/Link';
import { Message } from '@/ui/Message';
import { QueryError } from '@/ui/QueryError';
import { Skeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import {
  DELIVERY_OPTIONS,
  availableDates,
  checkoutSchema,
  deliveryOption,
  deliveryPriceCents,
  fieldErrors,
  toDateKey,
  type CheckoutForm,
  type FieldErrors,
} from '../delivery';

type TextKey = Exclude<keyof CheckoutForm, 'method' | 'date' | 'slot' | 'payment'>;
type InputProps = Omit<
  Parameters<typeof Field>[0],
  'value' | 'onChangeText' | 'error' | 'ref' | 'label'
>;

/** Top to bottom, as on the screen. The next key and the first error both follow it. */
const FIELD_ORDER: readonly TextKey[] = [
  'recipientName',
  'street',
  'city',
  'postcode',
  'courierNote',
  'contactName',
  'email',
  'phone',
  'cardMessage',
];

function initialForm(user: User | null): CheckoutForm {
  return {
    method: 'standard',
    date: '',
    slot: DELIVERY_OPTIONS[0]!.slots[0]!,
    contactName: user?.name ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    recipientName: user?.address?.recipientName ?? '',
    street: user?.address?.street ?? '',
    city: user?.address?.city ?? '',
    postcode: user?.address?.postcode ?? '',
    cardMessage: '',
    courierNote: '',
    payment: 'card-on-delivery',
  };
}

export function CheckoutScreen() {
  const user = useSession((s) => s.user);
  const { cart, error, refetch } = usePricedCart();
  return (
    <Page title="Checkout">
      {error ? (
        <QueryError title="Checkout did not load" error={error} retry={refetch} />
      ) : cart === null ? (
        <Container style={{ paddingTop: space.xl, gap: space.lg }}>
          <Skeleton width={260} height={54} />
          <Skeleton height={320} />
        </Container>
      ) : cart.lines.length === 0 || cart.unavailable.length > 0 ? (
        <Message
          level={1}
          title={cart.lines.length === 0 ? 'Your bag is empty' : 'Something in your bag sold out'}
          body={
            cart.lines.length === 0
              ? 'Add some flowers before checking out.'
              : 'Remove it, then come back here.'
          }
        >
          <Button
            label={cart.lines.length === 0 ? 'Browse the shop' : 'Review your bag'}
            href={cart.lines.length === 0 ? '/shop' : '/bag'}
          />
        </Message>
      ) : (
        <Form key={user?.id ?? 'guest'} cart={cart} user={user} />
      )}
    </Page>
  );
}

function Form({ cart, user }: { cart: PricedCart; user: User | null }) {
  const router = useRouter();
  const { isCompact } = useBreakpoint();
  const products = useProducts();
  const stems = useStems();
  const placeOrder = usePlaceOrder();
  const [requestId] = useState(createId);
  const [dates] = useState(() => availableDates(new Date()));
  const [form, setForm] = useState(() => ({ ...initialForm(user), date: toDateKey(dates[0]!) }));
  const [errors, setErrors] = useState<FieldErrors<CheckoutForm>>({});
  const inputs = useRef<Partial<Record<TextKey, ComponentRef<typeof TextInput> | null>>>({});

  const option = deliveryOption(form.method);
  const pickup = form.method === 'pickup';
  const deliveryCents = deliveryPriceCents(form.method, cart.subtotalCents);

  const set = <K extends keyof CheckoutForm>(key: K, value: CheckoutForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const focusNext = (key: TextKey) =>
    inputs.current[FIELD_ORDER[FIELD_ORDER.indexOf(key) + 1] ?? key]?.focus();

  const field = (key: TextKey, label: string, props?: InputProps) => (
    <Field
      {...(props?.multiline
        ? {}
        : {
            returnKeyType: 'next' as const,
            submitBehavior: 'submit' as const,
            onSubmitEditing: () => focusNext(key),
          })}
      {...props}
      label={label}
      ref={(node) => {
        inputs.current[key] = node;
      }}
      value={form[key]}
      error={errors[key]}
      onChangeText={(v) => set(key, v)}
      editable={!placeOrder.isPending}
    />
  );

  const submit = () => {
    const parsed = checkoutSchema.safeParse(form);
    if (!parsed.success) {
      const found = fieldErrors<CheckoutForm>(parsed.error);
      setErrors(found);
      const first = FIELD_ORDER.find((key) => found[key]);
      if (first) inputs.current[first]?.focus();
      return;
    }
    placeOrder.mutate(
      {
        requestId,
        userId: user?.id ?? null,
        form: parsed.data,
        lines: cart.lines.map((l) => l.line),
        products: products.data ?? [],
        stems: stems.map,
      },
      {
        onSuccess: (order) => {
          router.replace({ pathname: '/order', params: { id: order.id, placed: '1' } });
          useCart.getState().clear();
        },
      },
    );
  };

  const problems = Object.values(errors).filter(Boolean).length;

  return (
    <Container style={styles.page}>
      <View style={{ gap: 6 }}>
        <Text variant="title" level={1}>
          Checkout
        </Text>
        {user ? null : (
          <Text color="inkSoft">
            Ordering as a guest.{' '}
            <TextLink href={{ pathname: '/sign-in', params: { next: '/checkout' } }}>
              Sign in
            </TextLink>{' '}
            to fill this in from your account.
          </Text>
        )}
      </View>
      <View style={isCompact ? styles.stack : styles.columns}>
        <View style={[styles.form, !isCompact && styles.formWide]}>
          <Section title="How should they arrive?">
            <View role="radiogroup" aria-label="Delivery method" style={{ gap: 10 }}>
              {DELIVERY_OPTIONS.map((o) => {
                const cents = deliveryPriceCents(o.id, cart.subtotalCents);
                return (
                  <Choice
                    key={o.id}
                    title={o.name}
                    detail={o.detail}
                    trailing={cents === 0 ? 'Free' : formatMoney(cents)}
                    selected={form.method === o.id}
                    onPress={() => setForm((f) => ({ ...f, method: o.id, slot: o.slots[0]! }))}
                  />
                );
              })}
            </View>
          </Section>

          <Section title="Which day?">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              role="radiogroup"
              aria-label="Day"
              contentContainerStyle={isCompact ? { gap: 8 } : styles.wrapDays}
            >
              {dates.map((d) => {
                const key = toDateKey(d);
                return (
                  <Chip
                    key={key}
                    kind="radio"
                    label={d.toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}
                    selected={form.date === key}
                    onPress={() => set('date', key)}
                  />
                );
              })}
            </ScrollView>
            <View role="radiogroup" aria-label="Time" style={styles.chips}>
              {option.slots.map((s) => (
                <Chip
                  key={s}
                  kind="radio"
                  label={s.replace('-', ' to ')}
                  selected={form.slot === s}
                  onPress={() => set('slot', s)}
                />
              ))}
            </View>
          </Section>

          {pickup ? null : (
            <Section title="Who are they for?">
              {field('recipientName', 'Recipient', { autoComplete: 'off' })}
              {field('street', 'Street and house number', { autoComplete: 'street-address' })}
              <View style={styles.pair}>
                {field('city', 'City', { inRow: true, autoComplete: 'postal-address-locality' })}
                {field('postcode', 'Postcode', {
                  inRow: true,
                  autoComplete: 'postal-code',
                  autoCapitalize: 'characters',
                })}
              </View>
              {field('courierNote', 'Note for the courier', {
                optional: true,
                placeholder: 'Blue door, second bell',
                maxLength: 200,
              })}
            </Section>
          )}

          <Section title="Your details">
            {field('contactName', 'Your name', { autoComplete: 'name' })}
            <View style={styles.pair}>
              {field('email', 'Email', {
                inRow: true,
                autoComplete: 'email',
                inputMode: 'email',
                autoCapitalize: 'none',
              })}
              {field('phone', 'Phone', { inRow: true, autoComplete: 'tel', inputMode: 'tel' })}
            </View>
            {field('cardMessage', 'Message on the card', {
              optional: true,
              multiline: true,
              maxLength: 200,
              hint: `Handwritten, ${200 - form.cardMessage.length} characters left`,
            })}
          </Section>

          <Section title="Payment">
            <View role="radiogroup" aria-label="Payment" style={{ gap: 10 }}>
              <Choice
                title={pickup ? 'Card at the studio' : 'Card on delivery'}
                detail={pickup ? 'Pay when you collect' : 'The courier brings a card reader'}
                selected={form.payment === 'card-on-delivery'}
                onPress={() => set('payment', 'card-on-delivery')}
              />
              <Choice
                title="Cash"
                detail={pickup ? 'Pay when you collect' : 'Exact change is appreciated'}
                selected={form.payment === 'cash-on-delivery'}
                onPress={() => set('payment', 'cash-on-delivery')}
              />
            </View>
          </Section>
        </View>

        <View style={[styles.summary, !isCompact && styles.summaryWide]}>
          <Text variant="subheading" level={2}>
            Your order
          </Text>
          {cart.lines.map((l) => (
            <View key={l.line.id} style={styles.line}>
              <LineImage
                image={l.image}
                design={l.line.type === 'bouquet' ? l.line.design : null}
                width={56}
              />
              <View style={{ flex: 1 }}>
                <Text variant="label">{l.title}</Text>
                <Text variant="small" color="inkSoft">
                  {l.line.quantity > 1 ? `${l.line.quantity} × ` : ''}
                  {l.detail}
                </Text>
              </View>
              <Text variant="small" style={{ fontVariant: ['tabular-nums'] }}>
                {formatMoney(l.totalCents)}
              </Text>
            </View>
          ))}
          <Summary subtotalCents={cart.subtotalCents} deliveryCents={deliveryCents}>
            {problems > 0 ? (
              <Text variant="small" color="danger" role="alert">
                {problems === 1 ? 'One detail needs' : `${problems} details need`} your attention.
              </Text>
            ) : null}
            {placeOrder.isError ? (
              <Text variant="small" color="danger" role="alert">
                {messageOf(placeOrder.error)}
              </Text>
            ) : null}
            <Button
              label="Place order"
              loading={placeOrder.isPending}
              onPress={submit}
              style={{ marginTop: 8 }}
            />
            <Text variant="small" color="inkSoft">
              Nothing is charged now. You pay when the flowers arrive.
            </Text>
          </Summary>
        </View>
      </View>
    </Container>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section} role="group" aria-label={title}>
      <Text variant="subheading" level={2}>
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingTop: space.xl, gap: space.xl },
  columns: { flexDirection: 'row', gap: space.xxl, alignItems: 'flex-start' },
  stack: { gap: space.xl },
  form: { gap: space.xl },
  formWide: { flex: 1, minWidth: 0 },
  section: { gap: space.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  wrapDays: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pair: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  summary: {
    gap: space.md,
    padding: space.lg,
    backgroundColor: colors.mist,
    borderRadius: radius.lg,
  },
  summaryWide: { width: 400 },
  line: { flexDirection: 'row', gap: 12, alignItems: 'center' },
});
