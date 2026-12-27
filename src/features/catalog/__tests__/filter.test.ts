import { relatedTo } from '../related';
import {
  emptyQuery,
  fromPrice,
  parseCatalogParams,
  queryCatalog,
  toCatalogParams,
} from '../filter';
import { seedProducts, seedStems } from '../repository';
import { photos, stemImages } from '../assets.generated';
import { CATEGORIES, COLOR_FAMILIES, OCCASIONS } from '../types';

const options = { categories: CATEGORIES, colors: COLOR_FAMILIES, occasions: OCCASIONS };
const ids = (q: Partial<typeof emptyQuery>) =>
  queryCatalog(seedProducts, { ...emptyQuery, ...q }).map((p) => p.id);

describe('catalog search', () => {
  it('returns everything for an empty query, with sold-out products last', () => {
    const all = queryCatalog(seedProducts, emptyQuery);
    expect(all).toHaveLength(seedProducts.length);
    const firstSoldOut = all.findIndex((p) => !p.inStock);
    expect(all.slice(firstSoldOut).every((p) => !p.inStock)).toBe(true);
  });

  it('matches every word, ignoring case, accents and plurals', () => {
    expect(ids({ search: 'PÉONY pink' })).toContain('orchard-row');
    expect(ids({ search: 'tulips yellow' })).toContain('yellow-tulips');
    expect(ids({ search: 'peony cactus' })).toEqual([]);
  });

  it('combines filters, and treats several colors as either-or', () => {
    const found = queryCatalog(seedProducts, {
      ...emptyQuery,
      category: 'bouquets',
      colors: ['red', 'orange'],
      occasion: 'love',
    });
    expect(found.length).toBeGreaterThan(0);
    for (const p of found) {
      expect(p.category).toBe('bouquets');
      expect(p.occasions).toContain('love');
      expect(p.colors.some((c) => c === 'red' || c === 'orange')).toBe(true);
    }
  });

  it('sorts by the lowest price of each product', () => {
    const prices = queryCatalog(seedProducts, { ...emptyQuery, sort: 'price-asc' })
      .filter((p) => p.inStock)
      .map(fromPrice);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it('does not reorder the source list', () => {
    const before = seedProducts.map((p) => p.id);
    queryCatalog(seedProducts, { ...emptyQuery, sort: 'name' });
    expect(seedProducts.map((p) => p.id)).toEqual(before);
  });
});

describe('catalog URL params', () => {
  it('survives a round trip', () => {
    const query = {
      search: 'rose',
      category: 'bunches',
      colors: ['pink', 'white'],
      occasion: 'thanks',
      price: 'under-50',
      sort: 'newest',
    } as const;
    expect(parseCatalogParams(toCatalogParams(query), options)).toEqual(query);
  });

  it('ignores values it does not know', () => {
    const parsed = parseCatalogParams(
      {
        category: 'weapons',
        color: 'pink,plaid,pink',
        sort: ['name', 'newest'],
        price: '<script>',
      },
      options,
    );
    expect(parsed).toEqual({ ...emptyQuery, colors: ['pink'], sort: 'name' });
  });
});

describe('seed data', () => {
  it('has a picture for every product and stem', () => {
    expect(seedProducts.filter((p) => !photos[p.image])).toEqual([]);
    expect(seedStems.filter((s) => !stemImages[s.id])).toEqual([]);
  });

  it('uses unique ids, slugs and variant ids', () => {
    const variants = seedProducts.flatMap((p) => p.variants.map((v) => v.id));
    for (const list of [seedProducts.map((p) => p.id), seedProducts.map((p) => p.slug), variants]) {
      expect(new Set(list).size).toBe(list.length);
    }
  });

  it('suggests related products without the product itself or sold-out ones', () => {
    for (const product of seedProducts) {
      const related = relatedTo(product, seedProducts);
      expect(related).toHaveLength(4);
      expect(related.some((p) => p.id === product.id || !p.inStock)).toBe(false);
    }
  });
});
