import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import type { Placement } from '../types';
import type { NodeValues } from './nodes';

/** Phones have no wheel; see useCanvasWheel.web.ts. */
export function useCanvasWheel(
  _node: NodeValues | undefined,
  _onPlace: (next: Placement) => void,
): RefObject<ComponentRef<typeof View> | null> | undefined {
  return undefined;
}
