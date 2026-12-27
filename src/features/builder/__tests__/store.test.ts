import AsyncStorage from '@react-native-async-storage/async-storage';
import { seedStems } from '@/features/catalog/repository';
import { toStemMap } from '../catalog';
import { emptyDesign } from '../design';
import { RECIPES } from '../recipes';
import { useSavedBouquets } from '../savedStore';
import { useBuilder } from '../store';

const stems = toStemMap(seedStems);
const builder = () => useBuilder.getState();
const design = () => builder().history.present;

beforeEach(() => builder().load(emptyDesign()));

describe('builder', () => {
  it('adds, moves, undoes and redoes', () => {
    builder().addStem('red-rose', stems);
    const { id } = design().items[0]!;
    builder().place(id, { x: 300, y: 400, rotation: 20, scale: 1.2 });
    expect(design().items[0]).toMatchObject({
      x: 300,
      y: 400,
      rotation: 20,
      scale: 1.2,
      pinned: true,
    });
    builder().undo();
    expect(design().items[0]?.pinned).toBe(false);
    builder().undo();
    expect(design().items).toEqual([]);
    builder().redo();
    builder().redo();
    expect(design().items[0]?.x).toBe(300);
  });

  it('drops the selection when its flower goes away', () => {
    builder().addStem('red-rose', stems);
    builder().select(design().items[0]!.id);
    builder().undo();
    expect(builder().selectedId).toBeNull();
  });

  it('selects the copy after duplicating', () => {
    builder().addStem('red-rose', stems);
    const { id } = design().items[0]!;
    builder().duplicate(id);
    expect(design().items).toHaveLength(2);
    expect(builder().selectedId).not.toBe(id);
    expect(builder().selectedId).toBe(design().items[1]!.id);
  });

  it('does not add typing to the undo list', () => {
    builder().setName('For Ada');
    builder().setNote('Hello');
    expect(builder().history.past).toEqual([]);
  });

  it('forgets which saved bouquet was open once you start over', () => {
    builder().load(emptyDesign(), { savedId: 's1', cartLineId: 'c1' });
    builder().applyRecipe(RECIPES[0]!, stems);
    expect(builder()).toMatchObject({ savedId: null, cartLineId: null });
  });

  it('comes back after a restart', async () => {
    builder().addStem('red-rose', stems);
    const saved = design();
    await new Promise((r) => setTimeout(r, 0));
    const stored = await AsyncStorage.getItem('anthology.draft');
    builder().load(emptyDesign());
    await AsyncStorage.setItem('anthology.draft', stored!);
    await useBuilder.persist.rehydrate();
    expect(design()).toEqual(saved);
  });
});

describe('saved bouquets', () => {
  it('saves over the same bouquet, deletes and restores', () => {
    const { save, remove, restore } = useSavedBouquets.getState();
    const id = save({ ...emptyDesign(), name: 'One' });
    expect(save({ ...emptyDesign(), name: 'Two' }, id)).toBe(id);
    const [only, ...rest] = useSavedBouquets.getState().bouquets;
    expect(rest).toEqual([]);
    expect(only?.design.name).toBe('Two');
    remove(id);
    expect(useSavedBouquets.getState().bouquets).toEqual([]);
    restore(only!);
    expect(useSavedBouquets.getState().bouquets).toEqual([only]);
  });
});
