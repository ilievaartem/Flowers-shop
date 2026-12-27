import type { StemMap } from './catalog';
import { TIE, clampPlacement } from './geometry';
import type { BouquetItem, Placement, StemKind } from './types';

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const DOME = { x: 500, y: 455 };

/** Lower kinds are painted first, so focal flowers end up in front of foliage. */
const LAYER: Record<StemKind, number> = { greenery: 0, filler: 1, accent: 2, focal: 3, decor: 4 };
/** Focal flowers take the centre; foliage makes the outline. */
const RING: Record<StemKind, number> = { focal: 0, accent: 1, decor: 2, filler: 3, greenery: 4 };

/** Small repeatable wobble per slot, so a re-tie looks hand-made but never random. */
function wobble(seed: number): number {
  const v = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
}

function leanFromTie(x: number, y: number): number {
  return (Math.atan2(x - TIE.x, TIE.y - y) * 180) / Math.PI;
}

function bloomSlot(index: number, count: number, kind: StemKind): Placement {
  const spread = Math.min(1, 0.42 + count * 0.034);
  const t = count === 1 ? 0 : Math.sqrt((index + 0.35) / count);
  const angle = index * GOLDEN_ANGLE - Math.PI / 2;
  const reach = kind === 'filler' ? 1.14 : 1;
  const x = DOME.x + Math.cos(angle) * t * 330 * spread * reach + wobble(index) * 10;
  const y = DOME.y + Math.sin(angle) * t * 235 * spread * reach + wobble(index + 50) * 10;
  return {
    x,
    y: y - (kind === 'filler' ? 26 : 0),
    rotation: leanFromTie(x, y) * 0.8 + wobble(index + 9) * 5,
    scale: 1.04 - t * 0.16,
  };
}

function foliageSlot(index: number, count: number): Placement {
  // Fan foliage across the back from the middle outward: 0, -1, +1, -2, +2 ...
  const step = Math.ceil(index / 2) * (index % 2 === 0 ? 1 : -1);
  const half = Math.max(1, Math.floor(count / 2));
  const lean = count === 1 ? -14 : (step / half) * 50 + wobble(index + 3) * 4;
  const rad = (lean * Math.PI) / 180;
  const reach = 560 - Math.abs(lean) * 1.4;
  return {
    x: TIE.x + Math.sin(rad) * reach,
    y: TIE.y - Math.cos(rad) * reach - 60,
    rotation: lean,
    scale: 1,
  };
}

/** Lay out every stem that has not been placed by hand, then sort into paint order. */
export function arrange(items: readonly BouquetItem[], stems: StemMap): BouquetItem[] {
  const kindOf = (item: BouquetItem): StemKind => stems.get(item.stemId)?.kind ?? 'accent';
  const foliage = items.filter((i) => kindOf(i) === 'greenery');
  const blooms = items
    .filter((i) => kindOf(i) !== 'greenery')
    .map((item, order) => ({ item, order }))
    .sort((a, b) => RING[kindOf(a.item)] - RING[kindOf(b.item)] || a.order - b.order)
    .map(({ item }) => item);

  const slots = new Map<string, Placement>();
  foliage.forEach((item, i) => slots.set(item.id, foliageSlot(i, foliage.length)));
  blooms.forEach((item, i) => slots.set(item.id, bloomSlot(i, blooms.length, kindOf(item))));

  const placed = items.map((item) =>
    item.pinned ? item : clampPlacement({ ...item, ...slots.get(item.id)! }),
  );
  // Once anything is hand-placed the customer owns the paint order too.
  if (items.some((i) => i.pinned)) return placed;
  return placed
    .map((item, order) => ({ item, order }))
    .sort(
      (a, b) =>
        LAYER[kindOf(a.item)] - LAYER[kindOf(b.item)] ||
        a.item.y - b.item.y ||
        a.order - b.order,
    )
    .map(({ item }) => item);
}
