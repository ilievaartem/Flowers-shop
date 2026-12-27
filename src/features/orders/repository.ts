import { z } from 'zod';
import type { StemMap } from '@/features/builder/catalog';
import { priceCart } from '@/features/cart/pricing';
import type { CartLine } from '@/features/cart/types';
import type { Product } from '@/features/catalog/types';
import { deliveryPriceCents, type CheckoutForm } from '@/features/checkout/delivery';
import { UserError } from '@/lib/errors';
import { createId } from '@/lib/id';
import { readJson, writeJson } from '@/lib/persist';
import { isRemote, requireSupabase } from '@/lib/supabase';
import { orderSchema, type Order } from './types';

export type PlaceOrderInput = {
  /** Made once per checkout, so a retried request can never create a second order. */
  requestId: string;
  userId: string | null;
  form: CheckoutForm;
  lines: CartLine[];
  products: readonly Product[];
  stems: StemMap;
};

export type OrdersRepository = {
  place: (input: PlaceOrderInput) => Promise<Order>;
  list: (userId: string | null) => Promise<Order[]>;
};

const storedOrder = z.object({ owner: z.string(), requestId: z.string(), order: orderSchema });
const storedOrders = z.array(storedOrder);
const GUEST = 'guest';
const readOrders = () => readJson('orders', storedOrders, []);

const orderNumber = (seed: string) => `AN-${seed.replace(/\D/g, '').padEnd(6, '0').slice(0, 6)}`;

/** Orders placed on this device. In demo mode that is all of them; otherwise guest orders only. */
async function keepOnDevice(owner: string, requestId: string, order: Order): Promise<void> {
  await writeJson('orders', [{ owner, requestId, order }, ...(await readOrders())].slice(0, 50));
}
async function listOnDevice(owner: string): Promise<Order[]> {
  return (await readOrders()).filter((o) => o.owner === owner).map((o) => o.order);
}

export const localOrders: OrdersRepository = {
  async place({ requestId, userId, form, lines, products, stems }) {
    const existing = (await readOrders()).find((o) => o.requestId === requestId);
    if (existing) return existing.order;
    const cart = priceCart(lines, products, stems);
    if (cart.unavailable.length > 0) {
      throw new UserError('Something in your bag has just sold out. Please review your bag.');
    }
    if (cart.lines.length === 0) throw new UserError('Your bag is empty.');
    const deliveryCents = deliveryPriceCents(form.method, cart.subtotalCents);
    const id = createId();
    const order: Order = {
      id,
      number: orderNumber(id),
      createdAt: new Date().toISOString(),
      status: 'received',
      lines: cart.lines.map((l) => ({
        title: l.title,
        detail: l.detail,
        quantity: l.line.quantity,
        unitCents: l.unitCents,
        image: l.image,
        design: l.line.type === 'bouquet' ? l.line.design : null,
      })),
      subtotalCents: cart.subtotalCents,
      deliveryCents,
      totalCents: cart.subtotalCents + deliveryCents,
      delivery: form,
    };
    await keepOnDevice(userId ?? GUEST, requestId, order);
    return order;
  },
  list: (userId) => listOnDevice(userId ?? GUEST),
};

/** Messages raised on purpose by `place_order`; anything else stays internal. */
const SERVER_MESSAGES: Record<string, string> = {
  unavailable_item: 'Something in your bag has just sold out. Please review your bag.',
  empty_order: 'Your bag is empty.',
  invalid_date: 'That delivery day has filled up. Please choose another.',
};

const remoteOrders: OrdersRepository = {
  async place({ requestId, userId, form, lines }) {
    const { data, error } = await requireSupabase().rpc('place_order', {
      p_request_id: requestId,
      p_delivery: form,
      p_lines: lines.map((l) =>
        l.type === 'product'
          ? { type: l.type, product_id: l.productId, variant_id: l.variantId, quantity: l.quantity }
          : { type: l.type, design: l.design, quantity: l.quantity },
      ),
    });
    if (error) {
      const known = SERVER_MESSAGES[error.message];
      throw known ? new UserError(known) : error;
    }
    const order = orderSchema.parse(data);
    if (userId === null) await keepOnDevice(GUEST, requestId, order);
    return order;
  },
  async list(userId) {
    if (userId === null) return listOnDevice(GUEST);
    const { data, error } = await requireSupabase().rpc('my_orders');
    if (error) throw error;
    return z.array(orderSchema).parse(data ?? []);
  },
};

export const ordersRepository = isRemote ? remoteOrders : localOrders;
