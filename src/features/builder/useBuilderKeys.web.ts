import { useEffect } from 'react';
import { useStems } from '@/features/catalog/queries';
import { useBuilder } from './store';

const STEP = 12;
const TURN = 5;
const GROW = 0.06;

export function useBuilderKeys(active: boolean): void {
  const { map: stems } = useStems();
  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable]')) return;
      const s = useBuilder.getState();
      const key = event.key.toLowerCase();
      const command = event.ctrlKey || event.metaKey;

      if (command && key === 'z') {
        event.preventDefault();
        return event.shiftKey ? s.redo() : s.undo();
      }
      if (command && key === 'y') {
        event.preventDefault();
        return s.redo();
      }
      const item = s.history.present.items.find((i) => i.id === s.selectedId);
      if (!item || command || event.altKey) return;

      const far = event.shiftKey ? 4 : 1;
      const actions: Record<string, () => void> = {
        arrowleft: () => s.place(item.id, { ...item, x: item.x - STEP * far }),
        arrowright: () => s.place(item.id, { ...item, x: item.x + STEP * far }),
        arrowup: () => s.place(item.id, { ...item, y: item.y - STEP * far }),
        arrowdown: () => s.place(item.id, { ...item, y: item.y + STEP * far }),
        '[': () => s.place(item.id, { ...item, rotation: item.rotation - TURN }),
        ']': () => s.place(item.id, { ...item, rotation: item.rotation + TURN }),
        '-': () => s.place(item.id, { ...item, scale: item.scale - GROW }),
        '=': () => s.place(item.id, { ...item, scale: item.scale + GROW }),
        '+': () => s.place(item.id, { ...item, scale: item.scale + GROW }),
        d: () => s.duplicate(item.id),
        delete: () => s.remove(item.id, stems),
        backspace: () => s.remove(item.id, stems),
        escape: () => s.select(null),
      };
      const action = actions[key];
      if (!action) return;
      event.preventDefault();
      action();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, stems]);
}
