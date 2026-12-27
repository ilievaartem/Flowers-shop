import { z } from 'zod';

export const CATEGORIES = ['bouquets', 'bunches', 'dried', 'plants'] as const;
export const OCCASIONS = ['birthday', 'love', 'thanks', 'sympathy', 'home'] as const;
export const COLOR_FAMILIES = [
  'white',
  'pink',
  'red',
  'yellow',
  'orange',
  'purple',
  'green',
] as const;

export type Category = (typeof CATEGORIES)[number];
export type Occasion = (typeof OCCASIONS)[number];
export type ColorFamily = (typeof COLOR_FAMILIES)[number];

export const variantSchema = z.object({
  id: z.string(),
  label: z.string(),
  detail: z.string(),
  priceCents: z.number().int().nonnegative(),
});

export const productSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  latin: z.string(),
  category: z.enum(CATEGORIES),
  tagline: z.string(),
  description: z.string(),
  contains: z.array(z.string()),
  care: z.string(),
  colors: z.array(z.enum(COLOR_FAMILIES)),
  occasions: z.array(z.enum(OCCASIONS)),
  image: z.string(),
  variants: z.array(variantSchema).min(1),
  isNew: z.boolean(),
  inStock: z.boolean(),
  /** Higher sells better. Used for the default sort. */
  popularity: z.number().int(),
  addedOn: z.string(),
});

export const stemSchema = z.object({
  id: z.string(),
  name: z.string(),
  latin: z.string(),
  kind: z.enum(['focal', 'accent', 'filler', 'greenery', 'decor']),
  priceCents: z.number().int().nonnegative(),
  meaning: z.string(),
  width: z.number().positive(),
  attach: z.object({ x: z.number(), y: z.number() }),
  stemColor: z.string(),
});

export type Variant = z.infer<typeof variantSchema>;
export type Product = z.infer<typeof productSchema>;

export const categoryNames: Record<Category, string> = {
  bouquets: 'Bouquets',
  bunches: 'Single variety',
  dried: 'Dried',
  plants: 'Plants',
};
export const occasionNames: Record<Occasion, string> = {
  birthday: 'Birthday',
  love: 'Love',
  thanks: 'Thank you',
  sympathy: 'Sympathy',
  home: 'For the home',
};
