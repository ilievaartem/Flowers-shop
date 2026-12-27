import type { StemMap } from './catalog';
import { emptyDesign, fromRecipe, type Recipe } from './design';
import type { BouquetDesign } from './types';

export const RECIPES: readonly Recipe[] = [
  {
    id: 'old-garden',
    name: 'Old garden',
    stems: {
      'coral-peony': 2,
      'garden-rose': 3,
      'blush-rose': 3,
      waxflower: 3,
      eucalyptus: 4,
      'white-clover': 3,
    },
    wrap: 'ivory',
    ribbon: 'claret',
  },
  {
    id: 'hot-summer',
    name: 'Hot summer',
    stems: {
      sunflower: 3,
      'peach-dahlia': 2,
      'flame-tulip': 3,
      'billy-button': 5,
      'long-leaf': 4,
      'cape-daisy': 2,
    },
    wrap: 'kraft',
    ribbon: 'butter',
  },
  {
    id: 'midnight',
    name: 'After dark',
    stems: {
      'stargazer-lily': 2,
      'pink-peony': 2,
      'violet-daisy': 4,
      'blue-heronsbill': 4,
      'long-leaf': 4,
      redshank: 3,
    },
    wrap: 'ink',
    ribbon: 'lilac',
  },
  {
    id: 'snowfall',
    name: 'First snow',
    stems: {
      'moth-orchid': 1,
      'white-dahlia': 2,
      'cape-daisy': 4,
      chrysanthemum: 3,
      eucalyptus: 5,
      feather: 2,
    },
    wrap: 'sage',
    ribbon: 'silk',
  },
];

/** A balanced random bouquet: a few focal flowers, support, then foliage. */
export function surpriseRecipe(random: () => number = Math.random): Recipe {
  const pick = <T>(list: readonly T[], n: number): T[] => {
    const pool = [...list];
    return Array.from({ length: n }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]!);
  };
  const [a, b] = pick(
    [
      'red-rose',
      'blush-rose',
      'garden-rose',
      'coral-peony',
      'pink-peony',
      'coral-dahlia',
      'peach-dahlia',
      'white-dahlia',
      'sunflower',
      'bearded-iris',
    ],
    2,
  );
  const [c] = pick(['flame-tulip', 'freesia', 'cape-daisy', 'violet-daisy', 'billy-button'], 1);
  const [d] = pick(
    ['blue-heronsbill', 'white-clover', 'chrysanthemum', 'waxflower', 'redshank'],
    1,
  );
  const [e] = pick(['fern', 'eucalyptus', 'long-leaf', 'fine-leaf'], 1);
  return {
    id: 'surprise',
    name: 'Surprise',
    stems: { [a!]: 3, [b!]: 2, [c!]: 4, [d!]: 3, [e!]: 4 },
    wrap: pick(['kraft', 'ivory', 'blush', 'sage', 'ink'] as const, 1)[0]!,
    ribbon: pick(['silk', 'claret', 'lilac', 'moss', 'butter'] as const, 1)[0]!,
  };
}

/** The finished bouquet for a recipe, with stable ids so repeated renders match. */
export function recipeDesign(recipe: Recipe, stems: StemMap): BouquetDesign {
  let n = 0;
  const base = { ...emptyDesign(), name: recipe.name };
  return fromRecipe(recipe, base, () => `${recipe.id}-${n++}`, stems);
}
