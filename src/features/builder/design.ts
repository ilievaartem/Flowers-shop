import { arrange } from './arrange';
import type { StemMap } from './catalog';
import { TIE, clampPlacement } from './geometry';
import type { BouquetDesign, BouquetItem, Placement } from './types';

export const MAX_STEMS = 40;
export const MIN_BLOOMS = 3;
export const MAX_NOTE = 180;
export const MAX_NAME = 40;

export const emptyDesign = (): BouquetDesign => ({
  name: 'My bouquet',
  items: [],
  wrap: 'ivory',
  ribbon: 'claret',
  note: '',
});

const withItems = (design: BouquetDesign, items: BouquetItem[]): BouquetDesign => ({
  ...design,
  items,
});

export function addStem(
  design: BouquetDesign,
  stemId: string,
  id: string,
  stems: StemMap,
): BouquetDesign {
  if (design.items.length >= MAX_STEMS || !stems.has(stemId)) return design;
  const item: BouquetItem = {
    id,
    stemId,
    x: TIE.x,
    y: 500,
    rotation: 0,
    scale: 1,
    pinned: false,
  };
  return withItems(design, arrange([...design.items, item], stems));
}

export function removeItem(design: BouquetDesign, id: string, stems: StemMap): BouquetDesign {
  if (!design.items.some((i) => i.id === id)) return design;
  return withItems(
    design,
    arrange(
      design.items.filter((i) => i.id !== id),
      stems,
    ),
  );
}

export function duplicateItem(design: BouquetDesign, id: string, newId: string): BouquetDesign {
  const source = design.items.find((i) => i.id === id);
  if (!source || design.items.length >= MAX_STEMS) return design;
  const copy = clampPlacement({
    ...source,
    id: newId,
    x: source.x + 70,
    y: source.y + 46,
    pinned: true,
  });
  const index = design.items.indexOf(source);
  return withItems(design, [
    ...design.items.slice(0, index + 1),
    copy,
    ...design.items.slice(index + 1),
  ]);
}

export function placeItem(design: BouquetDesign, id: string, next: Placement): BouquetDesign {
  return withItems(
    design,
    design.items.map((i) => (i.id === id ? clampPlacement({ ...i, ...next, pinned: true }) : i)),
  );
}

export function reorderItem(
  design: BouquetDesign,
  id: string,
  dir: 'forward' | 'backward',
): BouquetDesign {
  const from = design.items.findIndex((i) => i.id === id);
  const to = from + (dir === 'forward' ? 1 : -1);
  if (from < 0 || to < 0 || to >= design.items.length) return design;
  const items = [...design.items];
  const [moved] = items.splice(from, 1);
  items.splice(to, 0, { ...moved!, pinned: true });
  return withItems(design, items);
}

/** Set how many of one stem are in the bouquet, adding or taking the newest first. */
export function setQuantity(
  design: BouquetDesign,
  stemId: string,
  quantity: number,
  newId: () => string,
  stems: StemMap,
): BouquetDesign {
  const own = design.items.filter((i) => i.stemId === stemId);
  const target = Math.max(0, Math.floor(quantity));
  if (target < own.length) {
    const drop = new Set(own.slice(target).map((i) => i.id));
    return withItems(
      design,
      arrange(
        design.items.filter((i) => !drop.has(i.id)),
        stems,
      ),
    );
  }
  let next = design;
  for (let n = own.length; n < target; n++) next = addStem(next, stemId, newId(), stems);
  return next;
}

/** Forget hand placement and tie everything again. */
export function retie(design: BouquetDesign, stems: StemMap): BouquetDesign {
  return withItems(
    design,
    arrange(
      design.items.map((i) => ({ ...i, pinned: false })),
      stems,
    ),
  );
}

export type Recipe = {
  id: string;
  name: string;
  stems: Readonly<Record<string, number>>;
  wrap: BouquetDesign['wrap'];
  ribbon: BouquetDesign['ribbon'];
};

export function fromRecipe(
  recipe: Recipe,
  base: BouquetDesign,
  newId: () => string,
  stems: StemMap,
): BouquetDesign {
  const items: BouquetItem[] = Object.entries(recipe.stems).flatMap(([stemId, count]) =>
    stems.has(stemId)
      ? Array.from({ length: count }, () => ({
          id: newId(),
          stemId,
          x: TIE.x,
          y: 500,
          rotation: 0,
          scale: 1,
          pinned: false,
        }))
      : [],
  );
  return { ...base, items: arrange(items, stems), wrap: recipe.wrap, ribbon: recipe.ribbon };
}

export type StemCount = { stemId: string; quantity: number };

export function countStems(items: readonly BouquetItem[]): StemCount[] {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item.stemId, (counts.get(item.stemId) ?? 0) + 1);
  return [...counts].map(([stemId, quantity]) => ({ stemId, quantity }));
}

export type DesignProblem = 'too-few-blooms' | null;

export function checkDesign(design: BouquetDesign, stems: StemMap): DesignProblem {
  const blooms = design.items.filter((i) => {
    const kind = stems.get(i.stemId)?.kind;
    return kind === 'focal' || kind === 'accent' || kind === 'filler';
  });
  return blooms.length < MIN_BLOOMS ? 'too-few-blooms' : null;
}
