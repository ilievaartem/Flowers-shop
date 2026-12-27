import { z } from 'zod';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createId } from '@/lib/id';
import { persisted } from '@/lib/persist';
import type { StemMap } from './catalog';
import {
  MAX_NAME,
  MAX_NOTE,
  addStem,
  duplicateItem,
  emptyDesign,
  fromRecipe,
  placeItem,
  removeItem,
  reorderItem,
  retie,
  setQuantity,
  type Recipe,
} from './design';
import { commit, redo, startHistory, undo, type History } from './history';
import { bouquetDesignSchema } from './schema';
import type { BouquetDesign, Placement, RibbonId, WrapId } from './types';

type Source = {
  /** The saved bouquet being edited, if any. */
  savedId: string | null;
  /** The bag line being edited, if any. */
  cartLineId: string | null;
};

type BuilderState = Source & {
  history: History<BouquetDesign>;
  selectedId: string | null;
  select: (id: string | null) => void;
  /** Opens a design as a fresh piece of work, with its own undo list. */
  load: (design: BouquetDesign, source?: Partial<Source>) => void;
  setSavedId: (id: string | null) => void;
  addStem: (stemId: string, stems: StemMap) => void;
  setQuantity: (stemId: string, quantity: number, stems: StemMap) => void;
  place: (id: string, next: Placement) => void;
  duplicate: (id: string) => void;
  remove: (id: string, stems: StemMap) => void;
  reorder: (id: string, dir: 'forward' | 'backward') => void;
  retie: (stems: StemMap) => void;
  applyRecipe: (recipe: Recipe, stems: StemMap) => void;
  clear: () => void;
  setWrap: (wrap: WrapId) => void;
  setRibbon: (ribbon: RibbonId) => void;
  setName: (name: string) => void;
  setNote: (note: string) => void;
  undo: () => void;
  redo: () => void;
};

/** Starting over must never overwrite the saved bouquet or bag line that was open before. */
const detached: Source = { savedId: null, cartLineId: null };

const keepSelected = (design: BouquetDesign, id: string | null) =>
  design.items.some((i) => i.id === id) ? id : null;

export const useBuilder = create<BuilderState>()(
  persist(
    (set) => {
      const change = (next: (d: BouquetDesign) => BouquetDesign, select?: string | null) =>
        set((s) => {
          const history = commit(s.history, next(s.history.present));
          if (history === s.history) return s;
          return {
            history,
            selectedId: keepSelected(history.present, select === undefined ? s.selectedId : select),
          };
        });
      const travel = (step: typeof undo) => () =>
        set((s) => {
          const history = step(s.history);
          return { history, selectedId: keepSelected(history.present, s.selectedId) };
        });
      /** Typing should not fill the undo list, so text replaces the present state. */
      const write = (patch: Partial<BouquetDesign>) =>
        set((s) => ({ history: { ...s.history, present: { ...s.history.present, ...patch } } }));

      return {
        history: startHistory(emptyDesign()),
        selectedId: null,
        savedId: null,
        cartLineId: null,
        select: (selectedId) => set((s) => (s.selectedId === selectedId ? s : { selectedId })),
        load: (design, source) =>
          set({
            history: startHistory(design),
            selectedId: null,
            savedId: source?.savedId ?? null,
            cartLineId: source?.cartLineId ?? null,
          }),
        setSavedId: (savedId) => set({ savedId }),
        addStem: (stemId, stems) => change((d) => addStem(d, stemId, createId(), stems), null),
        setQuantity: (stemId, quantity, stems) =>
          change((d) => setQuantity(d, stemId, quantity, createId, stems)),
        place: (id, next) => change((d) => placeItem(d, id, next)),
        duplicate: (id) => {
          const copy = createId();
          change((d) => duplicateItem(d, id, copy), copy);
        },
        remove: (id, stems) => change((d) => removeItem(d, id, stems)),
        reorder: (id, dir) => change((d) => reorderItem(d, id, dir)),
        retie: (stems) => change((d) => retie(d, stems), null),
        applyRecipe: (recipe, stems) => {
          change((d) => fromRecipe(recipe, d, createId, stems), null);
          set(detached);
        },
        clear: () => {
          change((d) => (d.items.length ? { ...d, items: [] } : d), null);
          set(detached);
        },
        setWrap: (wrap) => change((d) => (d.wrap === wrap ? d : { ...d, wrap })),
        setRibbon: (ribbon) => change((d) => (d.ribbon === ribbon ? d : { ...d, ribbon })),
        setName: (name) => write({ name: name.slice(0, MAX_NAME) }),
        setNote: (note) => write({ note: note.slice(0, MAX_NOTE) }),
        undo: travel(undo),
        redo: travel(redo),
      };
    },
    {
      ...persisted(
        'draft',
        z.object({
          design: bouquetDesignSchema.or(z.null()),
          savedId: z.string().nullable(),
          cartLineId: z.string().nullable(),
        }),
        (s: BuilderState) => ({
          design: s.history.present as BouquetDesign | null,
          savedId: s.savedId,
          cartLineId: s.cartLineId,
        }),
      ),
      // The draft is stored flat; put it back into the history.
      merge: (saved, current) => {
        const draft = z
          .object({
            design: bouquetDesignSchema,
            savedId: z.string().nullable(),
            cartLineId: z.string().nullable(),
          })
          .safeParse(saved);
        if (!draft.success) return current;
        const { design, savedId, cartLineId } = draft.data;
        return { ...current, history: startHistory(design), savedId, cartLineId };
      },
    },
  ),
);

export const useDesign = () => useBuilder((s) => s.history.present);
