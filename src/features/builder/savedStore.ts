import { z } from 'zod';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createId } from '@/lib/id';
import { persisted } from '@/lib/persist';
import { savedBouquetSchema } from './schema';
import type { BouquetDesign, SavedBouquet } from './types';

type SavedState = {
  bouquets: SavedBouquet[];
  /** Saves over `id` when given, otherwise keeps a new bouquet. Returns its id. */
  save: (design: BouquetDesign, id?: string | null) => string;
  remove: (id: string) => void;
  restore: (bouquet: SavedBouquet) => void;
  replace: (bouquets: SavedBouquet[]) => void;
};

export const useSavedBouquets = create<SavedState>()(
  persist(
    (set) => ({
      bouquets: [],
      save: (design, id) => {
        const next: SavedBouquet = {
          id: id ?? createId(),
          design,
          updatedAt: new Date().toISOString(),
        };
        set(({ bouquets }) => ({ bouquets: [next, ...bouquets.filter((b) => b.id !== next.id)] }));
        return next.id;
      },
      remove: (id) => set(({ bouquets }) => ({ bouquets: bouquets.filter((b) => b.id !== id) })),
      restore: (bouquet) =>
        set(({ bouquets }) => ({
          bouquets: [...bouquets.filter((b) => b.id !== bouquet.id), bouquet].sort((a, b) =>
            b.updatedAt.localeCompare(a.updatedAt),
          ),
        })),
      replace: (bouquets) => set({ bouquets }),
    }),
    persisted('bouquets', z.object({ bouquets: z.array(savedBouquetSchema) }), (s: SavedState) => ({
      bouquets: s.bouquets,
    })),
  ),
);
