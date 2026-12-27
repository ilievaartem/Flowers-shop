import { z } from 'zod';
import { MAX_NAME, MAX_NOTE, MAX_STEMS } from './design';

/** Guards designs read back from device storage, the database, or the cart. */
export const bouquetDesignSchema = z.object({
  name: z.string().min(1).max(MAX_NAME),
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        stemId: z.string().min(1),
        x: z.number().finite(),
        y: z.number().finite(),
        rotation: z.number().finite(),
        scale: z.number().positive(),
        pinned: z.boolean(),
      }),
    )
    .max(MAX_STEMS),
  wrap: z.enum(['none', 'kraft', 'ivory', 'blush', 'sage', 'ink']),
  ribbon: z.enum(['none', 'silk', 'claret', 'lilac', 'moss', 'butter']),
  note: z.string().max(MAX_NOTE),
});

export const savedBouquetSchema = z.object({
  id: z.string().min(1),
  design: bouquetDesignSchema,
  updatedAt: z.string(),
});
