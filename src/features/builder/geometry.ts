import type { Placement } from './types';

/** The canvas is measured in its own units so a design looks the same at any pixel size. */
export const CANVAS = { width: 1000, height: 1240 } as const;
/** Where every stem crosses and the ribbon sits. */
export const TIE = { x: 500, y: 930 } as const;
export const STEM_FOOT_Y = 1195;

export const LIMITS = {
  minScale: 0.5,
  maxScale: 1.8,
  minX: 60,
  maxX: 940,
  minY: 70,
  maxY: 860,
} as const;

export type Point = { x: number; y: number };

export function clamp(value: number, min: number, max: number): number {
  'worklet';
  return Math.min(max, Math.max(min, value));
}

/**
 * Keep degrees in (-180, 180] so springs always take the short way round.
 * Declared before its callers: worklets capture their closure and are not hoisted.
 */
export function normaliseAngle(deg: number): number {
  'worklet';
  const wrapped = ((deg % 360) + 360) % 360;
  return wrapped > 180 ? wrapped - 360 : wrapped;
}

export function clampPlacement<T extends Placement>(p: T): T {
  'worklet';
  return {
    ...p,
    x: clamp(p.x, LIMITS.minX, LIMITS.maxX),
    y: clamp(p.y, LIMITS.minY, LIMITS.maxY),
    scale: clamp(p.scale, LIMITS.minScale, LIMITS.maxScale),
    rotation: normaliseAngle(p.rotation),
  };
}

export type HitNode = Placement & { id: string; width: number; height: number };

/** Topmost node whose rotated ellipse contains the point. Ellipse, not box: petals have no corners. */
export function hitTest(nodes: readonly HitNode[], px: number, py: number): HitNode | null {
  'worklet';
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i]!;
    const a = (-n.rotation * Math.PI) / 180;
    const dx = px - n.x;
    const dy = py - n.y;
    const lx = dx * Math.cos(a) - dy * Math.sin(a);
    const ly = dx * Math.sin(a) + dy * Math.cos(a);
    const rx = Math.max(38, (n.width * n.scale) / 2);
    const ry = Math.max(38, (n.height * n.scale) / 2);
    if ((lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1) return n;
  }
  return null;
}

/** World position of a point given as an offset from the node centre. */
export function toWorld(p: Placement, dx: number, dy: number): Point {
  'worklet';
  const a = (p.rotation * Math.PI) / 180;
  const sx = dx * p.scale;
  const sy = dy * p.scale;
  return {
    x: p.x + sx * Math.cos(a) - sy * Math.sin(a),
    y: p.y + sx * Math.sin(a) + sy * Math.cos(a),
  };
}
