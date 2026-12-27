import { useCallback } from 'react';
import { tap } from '@/lib/haptics';
import { toast } from '@/lib/toast';
import type { StemMap } from './catalog';
import { MAX_STEMS } from './design';
import { useBuilder } from './store';

export function useAddStem(stems: StemMap): (stemId: string) => void {
  return useCallback(
    (stemId) => {
      const { history, addStem } = useBuilder.getState();
      if (history.present.items.length >= MAX_STEMS) {
        toast(`${MAX_STEMS} stems is as much as one hand can hold.`);
        return;
      }
      tap();
      addStem(stemId, stems);
    },
    [stems],
  );
}
