import { makeMutable, withDelay, withSpring, type SharedValue } from 'react-native-reanimated';
import { motion } from '@/theme/tokens';
import { TIE } from '../geometry';
import type { BouquetItem } from '../types';

/** The live transform of one stem. The flower and its drawn stalk both read it. */
export type NodeValues = {
  x: SharedValue<number>;
  y: SharedValue<number>;
  rotation: SharedValue<number>;
  scale: SharedValue<number>;
};

export type NodeMap = Record<string, NodeValues>;

/** New stems start below the frame and grow up into their place. */
export function createNode(item: BouquetItem, still: boolean): NodeValues {
  return still
    ? {
        x: makeMutable(item.x),
        y: makeMutable(item.y),
        rotation: makeMutable(item.rotation),
        scale: makeMutable(item.scale),
      }
    : {
        x: makeMutable(TIE.x + (item.x - TIE.x) * 0.15),
        y: makeMutable(1420),
        rotation: makeMutable(0),
        scale: makeMutable(item.scale * 0.8),
      };
}

export function moveNode(node: NodeValues, item: BouquetItem, delay: number, still: boolean): void {
  if (still) {
    node.x.set(item.x);
    node.y.set(item.y);
    node.rotation.set(item.rotation);
    node.scale.set(item.scale);
    return;
  }
  const to = (value: number) => withDelay(delay, withSpring(value, motion.spring));
  node.x.set(to(item.x));
  node.y.set(to(item.y));
  node.rotation.set(to(item.rotation));
  node.scale.set(to(item.scale));
}
