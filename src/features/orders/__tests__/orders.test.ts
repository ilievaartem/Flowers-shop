import AsyncStorage from '@react-native-async-storage/async-storage';
import { toStemMap } from '@/features/builder/catalog';
import { RECIPES, recipeDesign } from '@/features/builder/recipes';
import type { CartLine } from '@/features/cart/types';
import { seedProducts, seedStems } from '@/features/catalog/repository';
import { localOrders, type PlaceOrderInput } from '../repository';

const stems = toStemMap(seedStems);
const product: CartLine = {
  type: 'product',
  id: 'l1',
  productId: 'ember',
  variantId: 'ember-classic',
  quantity: 1,
};
const input = (patch: Partial<PlaceOrderInput> = {}): PlaceOrderInput => ({
  requestId: 'r1',
  userId: null,
  lines: [product],
  products: seedProducts,
  stems,
  form: {
    method: 'standard',
    date: '2027-01-05',
    slot: '10:00-13:00',
    contactName: 'Sam',
    email: 'sam@example.com',
    phone: '5551234567',
    recipientName: 'Ada',
    street: '5 Elm Street',
    city: 'Portland',
    postcode: '97201',
    cardMessage: '',
    courierNote: '',
    payment: 'cash-on-delivery',
  },
  ...patch,
});

beforeEach(() => AsyncStorage.clear());

describe('orders on this device', () => {
  it('prices the order from the catalog and adds delivery', async () => {
    const order = await localOrders.place(input());
    expect(order).toMatchObject({ subtotalCents: 7200, deliveryCents: 900, totalCents: 8100 });
    expect(order.number).toMatch(/^AN-\d{6}$/);
  });

  it('keeps the design of a custom bouquet with the order', async () => {
    const design = recipeDesign(RECIPES[1]!, stems);
    await localOrders.place(input({ lines: [{ type: 'bouquet', id: 'b', design, quantity: 1 }] }));
    const [saved] = await localOrders.list(null);
    expect(saved?.lines[0]?.design).toEqual(design);
  });

  it('returns the first order when the same request is sent twice', async () => {
    const first = await localOrders.place(input());
    const second = await localOrders.place(input());
    expect(second.id).toBe(first.id);
    expect(await localOrders.list(null)).toHaveLength(1);
  });

  it('keeps guest orders and account orders apart', async () => {
    await localOrders.place(input());
    await localOrders.place(input({ requestId: 'r2', userId: 'u1' }));
    expect(await localOrders.list(null)).toHaveLength(1);
    expect(await localOrders.list('u1')).toHaveLength(1);
    expect(await localOrders.list('u2')).toEqual([]);
  });

  it('refuses sold-out items and empty bags with a message for the customer', async () => {
    const soldOut = seedProducts.map((p) => ({ ...p, inStock: false }));
    await expect(localOrders.place(input({ products: soldOut }))).rejects.toThrow(/sold out/);
    await expect(localOrders.place(input({ lines: [] }))).rejects.toThrow('Your bag is empty.');
  });

  it('starts fresh when stored orders are unreadable', async () => {
    await AsyncStorage.setItem('anthology.orders', '{"broken":');
    expect(await localOrders.list(null)).toEqual([]);
  });
});
