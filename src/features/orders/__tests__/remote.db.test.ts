/**
 * Runs the real repositories against a local Supabase stack: `npm run test:db`.
 * Skipped by plain `npm test`, which needs no Docker.
 *
 * @jest-environment ./jest.db-environment.js
 */
import { createClient } from '@supabase/supabase-js';
import { authRepository } from '@/features/auth/repository';
import { startAccountSync } from '@/features/auth/sync';
import { toStemMap } from '@/features/builder/catalog';
import { RECIPES, recipeDesign } from '@/features/builder/recipes';
import { useSavedBouquets } from '@/features/builder/savedStore';
import { priceCart } from '@/features/cart/pricing';
import type { CartLine } from '@/features/cart/types';
import { catalogRepository, seedProducts, seedStems } from '@/features/catalog/repository';
import {
  availableDates,
  deliveryPriceCents,
  toDateKey,
  type CheckoutForm,
} from '@/features/checkout/delivery';
import { useFavorites } from '@/features/favorites/store';
import { createId } from '@/lib/id';
import { isRemote, requireSupabase } from '@/lib/supabase';
import { ordersRepository, type PlaceOrderInput } from '../repository';

jest.mock('@/lib/secureStorage', () => {
  const memory = new Map<string, string>();
  return {
    secureStorage: {
      getItem: async (k: string) => memory.get(k) ?? null,
      setItem: async (k: string, v: string) => void memory.set(k, v),
      removeItem: async (k: string) => void memory.delete(k),
    },
  };
});

const suite = isRemote ? describe : describe.skip;
const stems = toStemMap(seedStems);
const form: CheckoutForm = {
  method: 'standard',
  date: toDateKey(availableDates(new Date())[2]!),
  slot: '10:00-13:00',
  contactName: 'Sam Reed',
  email: 'sam@example.com',
  phone: '5551234567',
  recipientName: 'Ada Moss',
  street: '5 Elm Street',
  city: 'Portland',
  postcode: '97201',
  cardMessage: 'Hello',
  courierNote: '',
  payment: 'card-on-delivery',
};
const bouquets: CartLine[] = RECIPES.map((r, i) => ({
  type: 'bouquet',
  id: `b${i}`,
  design: recipeDesign(r, stems),
  quantity: i + 1,
}));
const input = (patch: Partial<PlaceOrderInput> = {}): PlaceOrderInput => ({
  requestId: createId(),
  userId: null,
  form,
  lines: bouquets,
  products: seedProducts,
  stems,
  ...patch,
});
const newEmail = () => `test-${createId()}@example.com`;
const until = async (check: () => Promise<boolean>) => {
  for (let i = 0; i < 40; i++) {
    if (await check()) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('Timed out');
};

suite('against Supabase', () => {
  beforeAll(() => {
    const { nodeFetch } = globalThis as unknown as { nodeFetch: typeof fetch };
    Object.defineProperty(globalThis, 'fetch', { value: nodeFetch, configurable: true });
  });
  afterEach(() => authRepository.signOut());

  it('serves the same catalog as the bundled seed', async () => {
    const byId = <T extends { id: string }>(list: T[]) =>
      [...list].sort((a, b) => a.id.localeCompare(b.id));
    expect(byId(await catalogRepository.listProducts())).toEqual(byId(seedProducts));
    expect(byId(await catalogRepository.listStems())).toEqual(byId(seedStems));
  });

  it('charges exactly what the app showed', async () => {
    const products: CartLine[] = seedProducts
      .filter((p) => p.inStock)
      .flatMap((p) =>
        p.variants.slice(0, 1).map((v) => ({
          type: 'product' as const,
          id: v.id,
          productId: p.id,
          variantId: v.id,
          quantity: 2,
        })),
      );
    const lines = [...bouquets, ...products];
    const shown = priceCart(lines, seedProducts, stems);
    const order = await ordersRepository.place(input({ lines }));
    expect(order.lines.map((l) => [l.title, l.detail, l.unitCents])).toEqual(
      shown.lines.map((l) => [l.title, l.detail, l.unitCents]),
    );
    expect(order.subtotalCents).toBe(shown.subtotalCents);
    expect(order.deliveryCents).toBe(deliveryPriceCents('standard', shown.subtotalCents));
  });

  it('ignores a repeated request', async () => {
    const same = input();
    const first = await ordersRepository.place(same);
    expect((await ordersRepository.place(same)).id).toBe(first.id);
  });

  it('refuses sold-out items, bad days and incomplete deliveries', async () => {
    const soldOut = seedProducts.find((p) => !p.inStock)!;
    const line: CartLine = {
      type: 'product',
      id: 'x',
      productId: soldOut.id,
      variantId: soldOut.variants[0]!.id,
      quantity: 1,
    };
    await expect(ordersRepository.place(input({ lines: [line] }))).rejects.toThrow(/sold out/);
    await expect(
      ordersRepository.place(input({ form: { ...form, date: '2020-01-01' } })),
    ).rejects.toThrow(/delivery day/);
    await expect(
      ordersRepository.place(input({ form: { ...form, street: '' } })),
    ).rejects.toMatchObject({
      message: 'invalid_delivery',
    });
  });

  it('shows each customer only their own orders, profile and bouquets', async () => {
    const ada = (await authRepository.signUp('Ada', newEmail(), 'sweet-peas')).user!;
    const address = { recipientName: 'Ada', street: '5 Elm', city: 'Portland', postcode: '97201' };
    await authRepository.updateProfile(ada, { name: 'Ada M', phone: '555', address });
    expect(await authRepository.current()).toMatchObject({ name: 'Ada M', address });
    const order = await ordersRepository.place(input({ userId: ada.id }));
    expect((await ordersRepository.list(ada.id)).map((o) => o.id)).toEqual([order.id]);
    await requireSupabase()
      .from('saved_bouquets')
      .insert({ id: createId(), user_id: ada.id, design: bouquets[0] });
    await authRepository.signOut();

    const eve = (await authRepository.signUp('Eve', newEmail(), 'sweet-peas')).user!;
    const db = requireSupabase();
    expect(await ordersRepository.list(eve.id)).toEqual([]);
    for (const table of ['orders', 'order_lines', 'saved_bouquets', 'favorites']) {
      expect((await db.from(table).select('*')).data ?? []).toEqual([]);
    }
    expect((await db.from('profiles').select('id')).data).toEqual([{ id: eve.id }]);
    // Writing as someone else, or around the order function, must fail.
    const forged = await db.from('favorites').insert({ user_id: ada.id, product_id: 'ember' });
    expect(forged.error).not.toBeNull();
    expect((await db.rpc('order_json', { p_order_id: order.id })).error).not.toBeNull();
    expect(
      (await db.from('orders').update({ total_cents: 1 }).eq('id', order.id).select()).data ?? [],
    ).toEqual([]);
    expect(
      (await db.from('products').update({ in_stock: false }).eq('id', 'ember').select()).data ?? [],
    ).toEqual([]);
  });

  it('explains wrong passwords and taken emails', async () => {
    const email = newEmail();
    await authRepository.signUp('Ada', email, 'sweet-peas');
    await authRepository.signOut();
    await expect(authRepository.signIn(email, 'wrong-password')).rejects.toThrow(/do not match/);
    await expect(authRepository.signUp('Eve', email, 'sweet-peas')).rejects.toThrow(
      /already an account/,
    );
  });

  it('merges what the device has into the account and mirrors later changes', async () => {
    const { user } = await authRepository.signUp('Ada', newEmail(), 'sweet-peas');
    const db = requireSupabase();
    useFavorites.getState().replace(['ember']);
    const id = useSavedBouquets.getState().save(recipeDesign(RECIPES[0]!, stems));
    const favorites = async () =>
      ((await db.from('favorites').select('product_id')).data ?? [])
        .map((r) => r.product_id)
        .sort();

    const stop = startAccountSync(user!.id);
    await until(async () => (await favorites()).length === 1);
    await until(
      async () => ((await db.from('saved_bouquets').select('id')).data ?? [])[0]?.id === id,
    );
    await new Promise((r) => setTimeout(r, 200));
    useFavorites.getState().toggle('orchard-row');
    await until(async () => (await favorites()).join() === 'ember,orchard-row');
    useSavedBouquets.getState().remove(id);
    await until(async () => (await db.from('saved_bouquets').select('id')).data?.length === 0);

    stop();
    expect(useFavorites.getState().ids).toEqual([]);
    expect(await favorites()).toEqual(['ember', 'orchard-row']);
  });

  it('keeps anonymous visitors out of private tables', async () => {
    const guest = createClient(
      process.env.EXPO_PUBLIC_SUPABASE_URL!,
      process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
      {
        auth: { persistSession: false },
      },
    );
    for (const table of ['orders', 'order_lines', 'profiles', 'favorites', 'saved_bouquets']) {
      expect((await guest.from(table).select('*')).data ?? []).toEqual([]);
    }
  });
});
