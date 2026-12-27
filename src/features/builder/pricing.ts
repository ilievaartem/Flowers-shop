import { ribbonById, wrapById, type StemMap } from './catalog';
import { countStems } from './design';
import type { BouquetDesign } from './types';

/** Mirrors `bouquet_price_cents` in supabase/migrations. The server's figure is the one charged. */
export const TYING_FEE_CENTS = 800;

export type PriceLine = {
  stemId: string;
  name: string;
  quantity: number;
  unitCents: number;
  totalCents: number;
};

export type BouquetPrice = {
  lines: PriceLine[];
  stemsCents: number;
  wrapCents: number;
  ribbonCents: number;
  tyingCents: number;
  totalCents: number;
};

export function priceBouquet(
  design: Pick<BouquetDesign, 'items' | 'wrap' | 'ribbon'>,
  stems: StemMap,
): BouquetPrice {
  const lines = countStems(design.items).flatMap(({ stemId, quantity }) => {
    const stem = stems.get(stemId);
    if (!stem) return [];
    return [
      {
        stemId,
        name: stem.name,
        quantity,
        unitCents: stem.priceCents,
        totalCents: stem.priceCents * quantity,
      },
    ];
  });
  const stemsCents = lines.reduce((sum, l) => sum + l.totalCents, 0);
  const empty = design.items.length === 0;
  const wrapCents = empty ? 0 : wrapById(design.wrap).priceCents;
  const ribbonCents = empty ? 0 : ribbonById(design.ribbon).priceCents;
  const tyingCents = empty ? 0 : TYING_FEE_CENTS;
  return {
    lines,
    stemsCents,
    wrapCents,
    ribbonCents,
    tyingCents,
    totalCents: stemsCents + wrapCents + ribbonCents + tyingCents,
  };
}
