import { z } from 'zod';
import { bouquetDesignSchema } from '@/features/builder/schema';

export const MAX_LINE_QUANTITY = 20;

/** Lines hold references, never prices. Prices are read from the catalog every time. */
export const cartLineSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('product'),
    id: z.string(),
    productId: z.string(),
    variantId: z.string(),
    quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY),
  }),
  z.object({
    type: z.literal('bouquet'),
    id: z.string(),
    design: bouquetDesignSchema,
    quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY),
  }),
]);

export type CartLine = z.infer<typeof cartLineSchema>;
