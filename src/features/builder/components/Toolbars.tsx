import { StyleSheet, View } from 'react-native';
import { toast } from '@/lib/toast';
import { colors, radius } from '@/theme/tokens';
import { IconButton } from '@/ui/IconButton';
import type { StemMap } from '../catalog';
import { useBuilder, useDesign } from '../store';

export function HistoryBar({ stems }: { stems: StemMap }) {
  const canUndo = useBuilder((s) => s.history.past.length > 0);
  const canRedo = useBuilder((s) => s.history.future.length > 0);
  const { items } = useDesign();
  const { undo, redo, retie, clear } = useBuilder.getState();
  return (
    <View role="toolbar" aria-label="Bouquet" style={styles.bar}>
      <IconButton size={40} icon="corner-up-left" label="Undo" disabled={!canUndo} onPress={undo} />
      <IconButton
        size={40}
        icon="corner-up-right"
        label="Redo"
        disabled={!canRedo}
        onPress={redo}
      />
      <IconButton
        size={40}
        icon="refresh-cw"
        label="Tie it again"
        disabled={!items.some((i) => i.pinned)}
        onPress={() => retie(stems)}
      />
      <IconButton
        size={40}
        icon="trash-2"
        label="Clear everything"
        disabled={items.length === 0}
        onPress={() => {
          clear();
          toast('Bouquet cleared', { action: { label: 'Undo', onPress: undo } });
        }}
      />
    </View>
  );
}

const TURN = 15;
const GROW = 0.1;

/** Buttons for everything the drag handles do, for keyboards, switches and small screens. */
export function SelectionBar({ stems }: { stems: StemMap }) {
  const item = useBuilder((s) => s.history.present.items.find((i) => i.id === s.selectedId));
  if (!item) return null;
  const { place, duplicate, remove, reorder } = useBuilder.getState();
  const name = stems.get(item.stemId)?.name ?? 'stem';
  return (
    <View
      role="toolbar"
      aria-label={`Selected: ${name}`}
      style={[styles.bar, styles.raised]}
      testID="selection-bar"
    >
      <IconButton
        size={40}
        icon="rotate-ccw"
        label="Turn left"
        onPress={() => place(item.id, { ...item, rotation: item.rotation - TURN })}
      />
      <IconButton
        size={40}
        icon="rotate-cw"
        label="Turn right"
        onPress={() => place(item.id, { ...item, rotation: item.rotation + TURN })}
      />
      <IconButton
        size={40}
        icon="zoom-out"
        label="Smaller"
        onPress={() => place(item.id, { ...item, scale: item.scale - GROW })}
      />
      <IconButton
        size={40}
        icon="zoom-in"
        label="Larger"
        onPress={() => place(item.id, { ...item, scale: item.scale + GROW })}
      />
      <IconButton
        size={40}
        icon="chevron-up"
        label="Bring forward"
        onPress={() => reorder(item.id, 'forward')}
      />
      <IconButton
        size={40}
        icon="chevron-down"
        label="Send back"
        onPress={() => reorder(item.id, 'backward')}
      />
      <IconButton
        size={40}
        icon="copy"
        label={`Duplicate ${name}`}
        onPress={() => duplicate(item.id)}
      />
      <IconButton
        size={40}
        icon="trash-2"
        label={`Remove this ${name}`}
        onPress={() => remove(item.id, stems)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.pill },
  raised: {
    backgroundColor: colors.surface,
    paddingHorizontal: 6,
    boxShadow: '0 6px 24px rgba(44, 28, 43, 0.14)',
  },
});
