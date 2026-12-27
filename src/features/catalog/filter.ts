import type { Category, ColorFamily, Occasion, Product } from './types';

export const SORTS = ['featured', 'newest', 'price-asc', 'price-desc', 'name'] as const;
export type Sort = (typeof SORTS)[number];
export const sortNames: Record<Sort, string> = {
  featured: 'Most loved',
  newest: 'Newest',
  'price-asc': 'Price, low to high',
  'price-desc': 'Price, high to low',
  name: 'Name',
};

export const PRICE_BANDS = ['under-50', '50-90', 'over-90'] as const;
export type PriceBand = (typeof PRICE_BANDS)[number];
export const priceBandNames: Record<PriceBand, string> = {
  'under-50': 'Under $50',
  '50-90': '$50 to $90',
  'over-90': 'Over $90',
};

export type CatalogQuery = {
  search: string;
  category: Category | null;
  colors: readonly ColorFamily[];
  occasion: Occasion | null;
  price: PriceBand | null;
  sort: Sort;
};

export const emptyQuery: CatalogQuery = {
  search: '',
  category: null,
  colors: [],
  occasion: null,
  price: null,
  sort: 'featured',
};

export const fromPrice = (p: Product): number => Math.min(...p.variants.map((v) => v.priceCents));

function inBand(cents: number, band: PriceBand): boolean {
  if (band === 'under-50') return cents < 5000;
  if (band === '50-90') return cents >= 5000 && cents <= 9000;
  return cents > 9000;
}

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Every word must appear somewhere in the name, Latin name, contents, colour or occasion. */
function matches(p: Product, search: string): boolean {
  const words = plain(search).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const text = plain(
    [p.name, p.latin, p.tagline, p.category, ...p.contains, ...p.colors, ...p.occasions].join(' '),
  );
  return words.every(
    (w) => text.includes(w) || (w.length > 3 && text.includes(w.replace(/s$/, ''))),
  );
}

const compare: Record<Sort, (a: Product, b: Product) => number> = {
  featured: (a, b) => b.popularity - a.popularity,
  newest: (a, b) => b.addedOn.localeCompare(a.addedOn),
  'price-asc': (a, b) => fromPrice(a) - fromPrice(b),
  'price-desc': (a, b) => fromPrice(b) - fromPrice(a),
  name: (a, b) => a.name.localeCompare(b.name),
};

export function queryCatalog(products: readonly Product[], q: CatalogQuery): Product[] {
  return products
    .filter(
      (p) =>
        (q.category === null || p.category === q.category) &&
        (q.occasion === null || p.occasions.includes(q.occasion)) &&
        (q.colors.length === 0 || q.colors.some((c) => p.colors.includes(c))) &&
        (q.price === null || inBand(fromPrice(p), q.price)) &&
        matches(p, q.search),
    )
    .sort((a, b) => Number(b.inStock) - Number(a.inStock) || compare[q.sort](a, b));
}

type Params = Record<string, string | string[] | undefined>;
const oneOf = <T extends string>(options: readonly T[], value: unknown): T | null =>
  options.find((o) => o === value) ?? null;

/** URL params are untrusted: unknown values fall back to "no filter". */
export function parseCatalogParams(
  params: Params,
  options: {
    categories: readonly Category[];
    colors: readonly ColorFamily[];
    occasions: readonly Occasion[];
  },
): CatalogQuery {
  const first = (key: string) => {
    const v = params[key];
    return Array.isArray(v) ? v[0] : v;
  };
  const colors = (first('color') ?? '').split(',').flatMap((c) => oneOf(options.colors, c) ?? []);
  return {
    search: (first('q') ?? '').slice(0, 80),
    category: oneOf(options.categories, first('category')),
    colors: [...new Set(colors)],
    occasion: oneOf(options.occasions, first('occasion')),
    price: oneOf(PRICE_BANDS, first('price')),
    sort: oneOf(SORTS, first('sort')) ?? 'featured',
  };
}

export function toCatalogParams(q: CatalogQuery): Record<string, string | undefined> {
  return {
    q: q.search || undefined,
    category: q.category ?? undefined,
    color: q.colors.length ? q.colors.join(',') : undefined,
    occasion: q.occasion ?? undefined,
    price: q.price ?? undefined,
    sort: q.sort === 'featured' ? undefined : q.sort,
  };
}
