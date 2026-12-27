import { STEM_FOOT_Y, TIE, toWorld, type Point } from '../geometry';
import type { Placement } from '../types';

export const STEM_WIDTH = 11;
/** Stems are drawn this tall, then stretched, so moving one only ever changes a transform. */
export const STEM_LENGTH = 100;

export type Segment = { cx: number; cy: number; angle: number; stretch: number };

function between(a: Point, b: Point): Segment {
  'worklet';
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return {
    cx: (a.x + b.x) / 2,
    cy: (a.y + b.y) / 2,
    angle: Math.atan2(-dx, dy),
    stretch: Math.sqrt(dx * dx + dy * dy) / STEM_LENGTH,
  };
}

/** From the flower to the tie. `dx`/`dy` are the attachment point, measured from the image centre. */
export function upperStem(p: Placement, dx: number, dy: number): Segment {
  'worklet';
  return between(toWorld(p, dx, dy), TIE);
}

/** Below the tie the stems carry on and fan out the other way. */
export function lowerStem(x: number, seed: number): Segment {
  'worklet';
  const spread = Math.max(-95, Math.min(95, (TIE.x - x) * 0.24));
  return between(
    { x: TIE.x, y: TIE.y - 6 },
    { x: TIE.x + spread + (seed - 0.5) * 26, y: STEM_FOOT_Y - seed * 34 },
  );
}

/** Stable 0..1 number from an id, for tiny differences between stems. */
export function seedOf(id: string): number {
  let h = 7;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 1009;
  return h / 1009;
}
