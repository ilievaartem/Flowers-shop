import { toStemMap } from '@/features/builder/catalog';
import { emptyDesign } from '@/features/builder/design';
import { RECIPES, recipeDesign, surpriseRecipe } from '@/features/builder/recipes';
import { priceBouquet } from '@/features/builder/pricing';
import { seedProducts, seedStems } from '@/features/catalog/repository';
import { priceCart } from '../pricing';
import { useCart } from '../store';
import { MAX_LINE_QUANTITY } from '../types';

const stems = toStemMap(seedStems);
const design = recipeDesign(RECIPES[0]!, stems);
const cart = () => useCart.getState();

beforeEach(() => cart().clear());

describe('bag store', () => {
  it('merges the same product and size into one line, and caps the quantity', () => {
    cart().addProduct('ember', 'ember-classic', 2);
    cart().addProduct('ember', 'ember-classic');
    cart().addProduct('ember', 'ember-grand');
    expect(cart().lines.map((l) => l.quantity)).toEqual([3, 1]);
    cart().addProduct('ember', 'ember-classic', 99);
    expect(cart().lines[0]?.quantity).toBe(MAX_LINE_QUANTITY);
  });

  it('never drops below one through the quantity control', () => {
    cart().addProduct('ember', 'ember-classic');
    cart().setQuantity(cart().lines[0]!.id, 0);
    expect(cart().lines[0]?.quantity).toBe(1);
  });

  it('puts an undone removal back where it was, once', () => {
    for (const size of ['classic', 'generous', 'grand'])
      cart().addProduct('ember', `ember-${size}`);
    const before = cart().lines;
    const line = before[1]!;
    cart().remove(line.id);
    cart().restore(line, 1);
    cart().restore(line, 1);
    expect(cart().lines).toEqual(before);
  });

  it('updates a bouquet in place without touching its quantity', () => {
    cart().addBouquet(design);
    const { id } = cart().lines[0]!;
    cart().setQuantity(id, 3);
    cart().updateBouquet(id, { ...design, wrap: 'ink' });
    expect(cart().lines).toHaveLength(1);
    expect(cart().lines[0]).toMatchObject({ quantity: 3, design: { wrap: 'ink' } });
  });
});

describe('bag pricing', () => {
  it('totals products and bouquets', () => {
    cart().addProduct('ember', 'ember-classic', 2);
    cart().addBouquet(design);
    const priced = priceCart(cart().lines, seedProducts, stems);
    expect(priced.subtotalCents).toBe(2 * 7200 + priceBouquet(design, stems).totalCents);
    expect(priced.count).toBe(3);
  });

  it('sets aside sold-out, unknown and unbuildable lines instead of charging for them', () => {
    cart().addProduct('echeveria', 'echeveria-one');
    cart().addProduct('ember', 'no-such-size');
    cart().addBouquet({
      ...emptyDesign(),
      items: [{ id: 'a', stemId: 'gone', x: 0, y: 0, rotation: 0, scale: 1, pinned: false }],
    });
    const priced = priceCart(cart().lines, seedProducts, stems);
    expect(priced.lines).toEqual([]);
    expect(priced.unavailable).toHaveLength(3);
    expect(priced.subtotalCents).toBe(0);
  });
});

describe('recipes', () => {
  it('only use stems we stock', () => {
    for (const recipe of RECIPES) {
      expect(Object.keys(recipe.stems).filter((id) => !stems.has(id))).toEqual([]);
    }
  });

  it('surprises with a complete bouquet whatever the dice say', () => {
    for (const roll of [0, 0.25, 0.5, 0.999]) {
      const recipe = surpriseRecipe(() => roll);
      expect(Object.keys(recipe.stems)).toHaveLength(5);
      expect(Object.keys(recipe.stems).every((id) => stems.has(id))).toBe(true);
    }
  });
});
