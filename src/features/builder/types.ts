export type StemKind = 'focal' | 'accent' | 'filler' | 'greenery' | 'decor';

export type Stem = {
  id: string;
  name: string;
  latin: string;
  kind: StemKind;
  priceCents: number;
  meaning: string;
  /** Width of the image in canvas units when scale = 1. */
  width: number;
  /** Where the drawn stem meets the image, as a fraction of its box. */
  attach: { x: number; y: number };
  /** Greenery and picks carry their own stalk, so no extra stem is drawn above the wrap. */
  stemColor: string;
};

export type Placement = { x: number; y: number; rotation: number; scale: number };

/** One physical stem on the canvas. Array order is paint order. */
export type BouquetItem = Placement & {
  id: string;
  stemId: string;
  /** True once the customer has placed it by hand; auto-arranging leaves it alone. */
  pinned: boolean;
};

export type WrapId = 'none' | 'kraft' | 'ivory' | 'blush' | 'sage' | 'ink';
export type RibbonId = 'none' | 'silk' | 'claret' | 'lilac' | 'moss' | 'butter';

export type BouquetDesign = {
  name: string;
  items: BouquetItem[];
  wrap: WrapId;
  ribbon: RibbonId;
  note: string;
};

export type SavedBouquet = {
  id: string;
  design: BouquetDesign;
  updatedAt: string;
};
