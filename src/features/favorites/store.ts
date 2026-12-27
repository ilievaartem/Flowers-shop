import { z } from 'zod';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persisted } from '@/lib/persist';

type FavoritesState = {
  ids: string[];
  toggle: (productId: string) => void;
  replace: (ids: string[]) => void;
};

export const useFavorites = create<FavoritesState>()(
  persist(
    (set) => ({
      ids: [],
      toggle: (productId) =>
        set(({ ids }) => ({
          ids: ids.includes(productId) ? ids.filter((id) => id !== productId) : [productId, ...ids],
        })),
      replace: (ids) => set({ ids }),
    }),
    persisted('favorites', z.object({ ids: z.array(z.string()) }), (s: FavoritesState) => ({
      ids: s.ids,
    })),
  ),
);
