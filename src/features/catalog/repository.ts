import { z } from 'zod';
import type { Stem } from '@/features/builder/types';
import { requireSupabase, isRemote } from '@/lib/supabase';
import productsSeed from './seed/products.json';
import stemsSeed from './seed/stems.json';
import { productSchema, stemSchema, type Product } from './types';

export type CatalogRepository = {
  listProducts: () => Promise<Product[]>;
  listStems: () => Promise<Stem[]>;
};

export const seedProducts: Product[] = z.array(productSchema).parse(productsSeed);
export const seedStems: Stem[] = z.array(stemSchema).parse(stemsSeed);

const localCatalog: CatalogRepository = {
  listProducts: async () => seedProducts,
  listStems: async () => seedStems,
};

const productRow = z
  .object({
    id: z.string(),
    slug: z.string(),
    name: z.string(),
    latin: z.string(),
    category: z.string(),
    tagline: z.string(),
    description: z.string(),
    contains: z.array(z.string()),
    care: z.string(),
    colors: z.array(z.string()),
    occasions: z.array(z.string()),
    image: z.string(),
    is_new: z.boolean(),
    in_stock: z.boolean(),
    popularity: z.number(),
    added_on: z.string(),
    product_variants: z.array(
      z.object({
        id: z.string(),
        label: z.string(),
        detail: z.string(),
        price_cents: z.number(),
        position: z.number(),
      }),
    ),
  })
  .transform((row) =>
    productSchema.parse({
      ...row,
      isNew: row.is_new,
      inStock: row.in_stock,
      addedOn: row.added_on,
      variants: [...row.product_variants]
        .sort((a, b) => a.position - b.position)
        .map((v) => ({ id: v.id, label: v.label, detail: v.detail, priceCents: v.price_cents })),
    }),
  );

const stemRow = z
  .object({
    id: z.string(),
    name: z.string(),
    latin: z.string(),
    kind: z.string(),
    price_cents: z.number(),
    meaning: z.string(),
    width: z.number(),
    attach_x: z.number(),
    attach_y: z.number(),
    stem_color: z.string(),
  })
  .transform((row) =>
    stemSchema.parse({
      ...row,
      priceCents: row.price_cents,
      attach: { x: row.attach_x, y: row.attach_y },
      stemColor: row.stem_color,
    }),
  );

const remoteCatalog: CatalogRepository = {
  async listProducts() {
    const { data, error } = await requireSupabase()
      .from('products')
      .select('*, product_variants(*)')
      .order('popularity', { ascending: false });
    if (error) throw error;
    return z.array(productRow).parse(data);
  },
  async listStems() {
    const { data, error } = await requireSupabase().from('stems').select('*').order('position');
    if (error) throw error;
    return z.array(stemRow).parse(data);
  },
};

export const catalogRepository = isRemote ? remoteCatalog : localCatalog;
