import { z } from 'zod';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { BouquetDesign } from '@/features/builder/types';
import { createId } from '@/lib/id';
import { persisted } from '@/lib/persist';
import { MAX_LINE_QUANTITY, cartLineSchema, type CartLine } from './types';

type CartState = {
  lines: CartLine[];
  addProduct: (productId: string, variantId: string, quantity?: number) => void;
  addBouquet: (design: BouquetDesign) => void;
  updateBouquet: (lineId: string, design: BouquetDesign) => void;
  setQuantity: (lineId: string, quantity: number) => void;
  remove: (lineId: string) => void;
  restore: (line: CartLine, index: number) => void;
  clear: () => void;
};

const bounded = (n: number) => Math.min(MAX_LINE_QUANTITY, Math.max(1, Math.floor(n)));

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      addProduct: (productId, variantId, quantity = 1) =>
        set(({ lines }) => {
          const same = lines.find(
            (l) => l.type === 'product' && l.productId === productId && l.variantId === variantId,
          );
          if (same) {
            return {
              lines: lines.map((l) =>
                l === same ? { ...l, quantity: bounded(l.quantity + quantity) } : l,
              ),
            };
          }
          return {
            lines: [
              ...lines,
              {
                type: 'product',
                id: createId(),
                productId,
                variantId,
                quantity: bounded(quantity),
              },
            ],
          };
        }),
      addBouquet: (design) =>
        set(({ lines }) => ({
          lines: [...lines, { type: 'bouquet', id: createId(), design, quantity: 1 }],
        })),
      updateBouquet: (lineId, design) =>
        set(({ lines }) => ({
          lines: lines.map((l) => (l.id === lineId && l.type === 'bouquet' ? { ...l, design } : l)),
        })),
      setQuantity: (lineId, quantity) =>
        set(({ lines }) => ({
          lines: lines.map((l) => (l.id === lineId ? { ...l, quantity: bounded(quantity) } : l)),
        })),
      remove: (lineId) => set(({ lines }) => ({ lines: lines.filter((l) => l.id !== lineId) })),
      restore: (line, index) =>
        set(({ lines }) =>
          lines.some((l) => l.id === line.id)
            ? { lines }
            : { lines: [...lines.slice(0, index), line, ...lines.slice(index)] },
        ),
      clear: () => set({ lines: [] }),
    }),
    persisted('cart', z.object({ lines: z.array(cartLineSchema) }), (s: CartState) => ({
      lines: s.lines,
    })),
  ),
);
