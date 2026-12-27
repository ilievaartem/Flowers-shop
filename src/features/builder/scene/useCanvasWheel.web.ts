import { useEffect, useRef, type ComponentRef } from 'react';
import type { View } from 'react-native';
import { LIMITS, clamp, normaliseAngle } from '../geometry';
import type { Placement } from '../types';
import type { NodeValues } from './nodes';

/** Wheel resizes the selected flower; Shift + wheel turns it. One undo step per scroll. */
export function useCanvasWheel(node: NodeValues | undefined, onPlace: (next: Placement) => void) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const save = useRef(onPlace);
  useEffect(() => {
    save.current = onPlace;
  });

  useEffect(() => {
    const element = ref.current as unknown as HTMLElement | null;
    if (!element || !node) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const store = () => {
      timer = undefined;
      save.current({
        x: node.x.value,
        y: node.y.value,
        rotation: node.rotation.value,
        scale: node.scale.value,
      });
    };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const delta = event.deltaY || event.deltaX;
      if (event.shiftKey) node.rotation.value = normaliseAngle(node.rotation.value + delta * 0.08);
      else {
        node.scale.value = clamp(
          node.scale.value * Math.exp(-delta * 0.0011),
          LIMITS.minScale,
          LIMITS.maxScale,
        );
      }
      clearTimeout(timer);
      timer = setTimeout(store, 220);
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      element.removeEventListener('wheel', onWheel);
      if (timer !== undefined) {
        clearTimeout(timer);
        store();
      }
    };
  }, [node]);

  return ref;
}
