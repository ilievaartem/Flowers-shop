import type { Product } from './types';

/** Same kind first, then shared occasions, never something sold out. */
export function relatedTo(product: Product, all: readonly Product[], limit = 4): Product[] {
  const score = (p: Product) =>
    (p.category === product.category ? 3 : 0) +
    p.occasions.filter((o) => product.occasions.includes(o)).length +
    p.colors.filter((c) => product.colors.includes(c)).length;
  return all
    .filter((p) => p.id !== product.id && p.inStock)
    .sort((a, b) => score(b) - score(a) || b.popularity - a.popularity)
    .slice(0, limit);
}
