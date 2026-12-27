import { arrange } from '../arrange';
import { toStemMap } from '../catalog';
import {
  MAX_STEMS,
  addStem,
  checkDesign,
  countStems,
  duplicateItem,
  emptyDesign,
  placeItem,
  reorderItem,
  retie,
  setQuantity,
} from '../design';
import { LIMITS, hitTest, normaliseAngle, toWorld } from '../geometry';
import { commit, redo, startHistory, undo } from '../history';
import { priceBouquet } from '../pricing';
import { bouquetDesignSchema } from '../schema';
import type { BouquetDesign, Stem, StemKind } from '../types';

const stem = (id: string, kind: StemKind, priceCents: number): Stem => ({
  id,
  kind,
  priceCents,
  name: id,
  latin: id,
  meaning: '',
  width: 200,
  attach: { x: 0.5, y: 1 },
  stemColor: '#000',
});
const stems = toStemMap([
  stem('rose', 'focal', 450),
  stem('daisy', 'filler', 200),
  stem('fern', 'greenery', 150),
]);
let n = 0;
const nextId = () => `i${n++}`;
const build = (...ids: string[]): BouquetDesign =>
  ids.reduce((d, id) => addStem(d, id, nextId(), stems), emptyDesign());

describe('design', () => {
  it('ignores unknown stems and stops at the stem limit', () => {
    expect(addStem(emptyDesign(), 'nope', 'x', stems).items).toHaveLength(0);
    const full = setQuantity(emptyDesign(), 'rose', MAX_STEMS + 10, nextId, stems);
    expect(full.items).toHaveLength(MAX_STEMS);
    expect(duplicateItem(full, full.items[0]!.id, 'z').items).toHaveLength(MAX_STEMS);
  });

  it('keeps hand-placed stems still when more are added', () => {
    let d = build('rose', 'rose', 'rose');
    const id = d.items[0]!.id;
    d = placeItem(d, id, { x: 200, y: 300, rotation: 20, scale: 1.2 });
    d = addStem(d, 'daisy', nextId(), stems);
    expect(d.items.find((i) => i.id === id)).toMatchObject({
      x: 200,
      y: 300,
      rotation: 20,
      scale: 1.2,
    });
  });

  it('retie releases hand-placed stems', () => {
    const d = build('rose', 'rose');
    const moved = placeItem(d, d.items[0]!.id, { x: 100, y: 100, rotation: 90, scale: 1 });
    expect(retie(moved, stems).items.every((i) => !i.pinned && i.y > 200)).toBe(true);
  });

  it('clamps placement to the canvas', () => {
    const d = build('rose');
    const moved = placeItem(d, d.items[0]!.id, { x: -999, y: 9999, rotation: 725, scale: 99 });
    expect(moved.items[0]).toMatchObject({
      x: LIMITS.minX,
      y: LIMITS.maxY,
      scale: LIMITS.maxScale,
      rotation: 5,
    });
  });

  it('changes quantity both ways and removes the newest first', () => {
    let d = setQuantity(build('rose'), 'rose', 4, nextId, stems);
    const first = d.items.find((i) => i.stemId === 'rose')!.id;
    expect(countStems(d.items)).toEqual([{ stemId: 'rose', quantity: 4 }]);
    d = setQuantity(d, 'rose', 1, nextId, stems);
    expect(d.items.map((i) => i.id)).toEqual([first]);
  });

  it('duplicates directly in front of the source, and reorders', () => {
    const d = build('rose', 'daisy');
    const dup = duplicateItem(d, d.items[0]!.id, 'copy');
    expect(dup.items[1]!.id).toBe('copy');
    expect(reorderItem(dup, 'copy', 'forward').items[2]!.id).toBe('copy');
    expect(reorderItem(dup, dup.items[0]!.id, 'backward')).toBe(dup);
  });

  it('needs three blooms; greenery does not count', () => {
    expect(checkDesign(build('rose', 'rose', 'fern', 'fern'), stems)).toBe('too-few-blooms');
    expect(checkDesign(build('rose', 'rose', 'daisy'), stems)).toBeNull();
  });
});

describe('arrange', () => {
  it('is repeatable, stays on the canvas and paints foliage first', () => {
    const d = build('rose', 'fern', 'daisy', 'rose', 'fern', 'daisy', 'rose');
    expect(arrange(d.items, stems)).toEqual(arrange(d.items, stems));
    expect(d.items.slice(0, 2).every((i) => i.stemId === 'fern')).toBe(true);
    for (const i of d.items) {
      expect(i.x).toBeGreaterThanOrEqual(LIMITS.minX);
      expect(i.x).toBeLessThanOrEqual(LIMITS.maxX);
      expect(i.y).toBeLessThanOrEqual(LIMITS.maxY);
    }
  });
});

describe('pricing', () => {
  it('adds stems, wrap, ribbon and tying', () => {
    const d = {
      ...build('rose', 'rose', 'daisy'),
      wrap: 'kraft' as const,
      ribbon: 'silk' as const,
    };
    expect(priceBouquet(d, stems)).toMatchObject({
      stemsCents: 1100,
      totalCents: 1100 + 400 + 300 + 800,
    });
  });
  it('charges nothing for an empty bouquet', () => {
    expect(priceBouquet(emptyDesign(), stems).totalCents).toBe(0);
  });
});

describe('history', () => {
  it('undoes, redoes and drops the future on a new commit', () => {
    let h = startHistory('a');
    h = commit(commit(h, 'b'), 'c');
    h = undo(undo(h));
    expect(h.present).toBe('a');
    expect(undo(h)).toBe(h);
    h = redo(h);
    expect(h.present).toBe('b');
    h = commit(h, 'd');
    expect(redo(h)).toBe(h);
    expect(commit(h, 'd')).toBe(h);
  });
});

describe('geometry', () => {
  it('hits the topmost node and respects rotation', () => {
    const base = { x: 100, y: 100, scale: 1, rotation: 0 };
    const nodes = [
      { ...base, id: 'low', width: 200, height: 200 },
      { ...base, id: 'thin', width: 80, height: 400, rotation: 90 },
    ];
    expect(hitTest(nodes, 100, 100)?.id).toBe('thin');
    expect(hitTest(nodes, 280, 100)?.id).toBe('thin');
    expect(hitTest(nodes, 100, 180)?.id).toBe('low');
    expect(hitTest(nodes, 600, 600)).toBeNull();
  });
  it('maps local offsets to the canvas', () => {
    const p = toWorld({ x: 10, y: 10, rotation: 90, scale: 2 }, 0, 5);
    expect(p.x).toBeCloseTo(0);
    expect(p.y).toBeCloseTo(10);
    expect(normaliseAngle(350)).toBe(-10);
  });
});

describe('schema', () => {
  it('accepts real designs and rejects broken ones', () => {
    const d = build('rose', 'daisy');
    expect(bouquetDesignSchema.safeParse(JSON.parse(JSON.stringify(d))).success).toBe(true);
    expect(bouquetDesignSchema.safeParse({ ...d, wrap: 'gold' }).success).toBe(false);
  });
});
