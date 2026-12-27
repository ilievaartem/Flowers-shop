import type { RibbonId, Stem, StemKind, WrapId } from './types';

export type WrapOption = {
  id: WrapId;
  name: string;
  priceCents: number;
  /** Outer sheet, inner sheet, fold shadow. */
  colors: { outer: string; inner: string; shade: string };
};

export const WRAPS: readonly WrapOption[] = [
  {
    id: 'none',
    name: 'Bare stems',
    priceCents: 0,
    colors: { outer: '#FFFFFF', inner: '#FFFFFF', shade: '#DDDDDD' },
  },
  {
    id: 'kraft',
    name: 'Kraft',
    priceCents: 400,
    colors: { outer: '#C49A6C', inner: '#DDBD94', shade: '#8F6A42' },
  },
  {
    id: 'ivory',
    name: 'Ivory linen',
    priceCents: 600,
    colors: { outer: '#EFE8DA', inner: '#FBF7EE', shade: '#C9BFA9' },
  },
  {
    id: 'blush',
    name: 'Blush',
    priceCents: 600,
    colors: { outer: '#E9BFC3', inner: '#F6DDDD', shade: '#C28E96' },
  },
  {
    id: 'sage',
    name: 'Sage',
    priceCents: 600,
    colors: { outer: '#A9B79C', inner: '#CBD5C0', shade: '#78886B' },
  },
  {
    id: 'ink',
    name: 'Ink',
    priceCents: 700,
    colors: { outer: '#39333F', inner: '#6D6574', shade: '#1D1922' },
  },
];

export type RibbonOption = {
  id: RibbonId;
  name: string;
  priceCents: number;
  color: string;
  dark: string;
};

export const RIBBONS: readonly RibbonOption[] = [
  { id: 'none', name: 'Twine', priceCents: 0, color: '#B99B6B', dark: '#8C7144' },
  { id: 'silk', name: 'Silk ivory', priceCents: 300, color: '#F3EADB', dark: '#CDBFA6' },
  { id: 'claret', name: 'Claret', priceCents: 300, color: '#8E2B45', dark: '#5E1529' },
  { id: 'lilac', name: 'Lilac', priceCents: 300, color: '#B9A3CF', dark: '#8A72A6' },
  { id: 'moss', name: 'Moss', priceCents: 300, color: '#5F7349', dark: '#3E4E2E' },
  { id: 'butter', name: 'Butter', priceCents: 300, color: '#EBCF7A', dark: '#BFA04A' },
];

export const STEM_KINDS: readonly { id: StemKind; name: string }[] = [
  { id: 'focal', name: 'Focal' },
  { id: 'accent', name: 'Accent' },
  { id: 'filler', name: 'Filler' },
  { id: 'greenery', name: 'Greenery' },
  { id: 'decor', name: 'Finishing' },
];

export const wrapById = (id: WrapId): WrapOption => WRAPS.find((w) => w.id === id) ?? WRAPS[0]!;
export const ribbonById = (id: RibbonId): RibbonOption =>
  RIBBONS.find((r) => r.id === id) ?? RIBBONS[0]!;

export type StemMap = ReadonlyMap<string, Stem>;
export const toStemMap = (stems: readonly Stem[]): StemMap => new Map(stems.map((s) => [s.id, s]));
