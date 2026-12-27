import type { StemMap } from '@/features/builder/catalog';
import { priceBouquet } from '@/features/builder/pricing';
import type { Product } from '@/features/catalog/types';
import type { CartLine } from './types';

export type PricedLine = {
  line: CartLine;
  title: string;
  detail: string;
  image: string | null;
  slug: string | null;
  unitCents: number;
  totalCents: number;
};

export type PricedCart = {
  lines: PricedLine[];
  /** Lines whose product or size left the catalog, or sold out. */
  unavailable: CartLine[];
  count: number;
  subtotalCents: number;
};

export function priceCart(
  lines: readonly CartLine[],
  products: readonly Product[],
  stems: StemMap,
): PricedCart {
  const priced: PricedLine[] = [];
  const unavailable: CartLine[] = [];
  for (const line of lines) {
    if (line.type === 'bouquet') {
      if (line.design.items.some((i) => !stems.has(i.stemId))) {
        unavailable.push(line);
        continue;
      }
      const unitCents = priceBouquet(line.design, stems).totalCents;
      const n = line.design.items.length;
      priced.push({
        line,
        title: line.design.name,
        detail: `Made by you, ${n} ${n === 1 ? 'stem' : 'stems'}`,
        image: null,
        slug: null,
        unitCents,
        totalCents: unitCents * line.quantity,
      });
      continue;
    }
    const product = products.find((p) => p.id === line.productId);
    const variant = product?.variants.find((v) => v.id === line.variantId);
    if (!product || !variant || !product.inStock) {
      unavailable.push(line);
      continue;
    }
    priced.push({
      line,
      title: product.name,
      detail: variant.detail ? `${variant.label}, ${variant.detail}` : variant.label,
      image: product.image,
      slug: product.slug,
      unitCents: variant.priceCents,
      totalCents: variant.priceCents * line.quantity,
    });
  }
  return {
    lines: priced,
    unavailable,
    count: priced.reduce((n, l) => n + l.line.quantity, 0),
    subtotalCents: priced.reduce((n, l) => n + l.totalCents, 0),
  };
}
