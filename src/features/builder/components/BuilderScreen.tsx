import { usePathname, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '@/features/auth/store';
import { useStems } from '@/features/catalog/queries';
import { useCart } from '@/features/cart/store';
import { toast } from '@/lib/toast';
import { Page } from '@/shell/Page';
import { colors, space } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';
import { AnimatedMoney } from '@/ui/AnimatedMoney';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { IconButton } from '@/ui/IconButton';
import { QueryError } from '@/ui/QueryError';
import { Skeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import type { StemMap } from '../catalog';
import { MIN_BLOOMS, checkDesign } from '../design';
import { CANVAS } from '../geometry';
import { priceBouquet } from '../pricing';
import { useSavedBouquets } from '../savedStore';
import { EditorCanvas } from '../scene/EditorCanvas';
import { useBuilder, useDesign } from '../store';
import { useBuilderKeys } from '../useBuilderKeys';
import { Contents } from './Contents';
import { Finish } from './Finish';
import { StemCatalog } from './StemCatalog';
import { HistoryBar, SelectionBar } from './Toolbars';

const DEFAULT_NAME = 'My bouquet';

export function BuilderScreen() {
  const ready = useSession((s) => s.ready);
  const { data, map, isError, error, refetch } = useStems();
  return (
    <Page
      fixed
      title="Make a bouquet"
      description="Choose every stem, drag, turn and size each flower, then pick the paper and ribbon."
    >
      {isError ? (
        <QueryError title="The stems did not load" error={error} retry={() => void refetch()} />
      ) : !ready || !data ? (
        <View style={styles.loading} aria-busy aria-label="Loading the flower bench">
          <Skeleton width={320} height={400} />
        </View>
      ) : (
        <Workbench stems={map} />
      )}
    </Page>
  );
}

const PANELS = ['Stems', 'Wrapping', 'Bouquet'] as const;
type Panel = (typeof PANELS)[number];

function Workbench({ stems }: { stems: StemMap }) {
  const { isCompact, isWide } = useBreakpoint();
  const [panel, setPanel] = useState<Panel>('Stems');
  useBuilderKeys(usePathname() === '/builder');

  if (isWide) {
    return (
      <View style={styles.bench}>
        <View style={[styles.side, styles.left]}>
          <Text variant="heading" level={1} style={styles.title}>
            Make a bouquet
          </Text>
          <StemCatalog stems={stems} columns={2} />
        </View>
        <Stage stems={stems} />
        <View style={[styles.side, styles.right]}>
          <ScrollView style={styles.fill} contentContainerStyle={styles.panel}>
            <Contents stems={stems} />
            <Finish />
          </ScrollView>
          <BuyBar stems={stems} />
        </View>
      </View>
    );
  }

  const tabs = (
    <View style={styles.fill}>
      <View role="radiogroup" aria-label="Panel" style={styles.tabs}>
        {PANELS.map((p) => (
          <Chip key={p} kind="radio" label={p} selected={p === panel} onPress={() => setPanel(p)} />
        ))}
      </View>
      {panel === 'Stems' ? (
        <StemCatalog stems={stems} columns={3} />
      ) : (
        <ScrollView
          style={styles.fill}
          contentContainerStyle={styles.panel}
          keyboardShouldPersistTaps="handled"
        >
          {panel === 'Wrapping' ? <Finish /> : <Contents stems={stems} />}
        </ScrollView>
      )}
      <BuyBar stems={stems} />
    </View>
  );
  return (
    <View style={[styles.bench, isCompact && styles.stack]}>
      <Text level={1} style={styles.spokenOnly}>
        Make a bouquet
      </Text>
      <View style={isCompact ? styles.stageCompact : styles.fill}>
        <Stage stems={stems} />
      </View>
      <View style={isCompact ? styles.sheet : styles.right}>{tabs}</View>
    </View>
  );
}

function Stage({ stems }: { stems: StemMap }) {
  const { isCompact } = useBreakpoint();
  const design = useDesign();
  const selectedId = useBuilder((s) => s.selectedId);
  const { select, place } = useBuilder.getState();
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const measure = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setRoom((r) => (r.width === width && r.height === height ? r : { width, height }));
  };
  const width = Math.floor(Math.min(room.width, (room.height * CANVAS.width) / CANVAS.height, 720));
  return (
    <View style={styles.stage}>
      <View style={[styles.canvasRoom, { margin: isCompact ? 6 : 20 }]} onLayout={measure}>
        {width > 0 ? (
          <EditorCanvas
            design={design}
            stems={stems}
            width={width}
            selectedId={selectedId}
            onSelect={select}
            onPlace={place}
          />
        ) : null}
        {design.items.length === 0 ? (
          <View style={styles.empty}>
            <Text variant={isCompact ? 'subheading' : 'heading'} align="center">
              Add your first stem
            </Text>
            <Text variant="small" color="inkSoft" align="center">
              Or start from one of our ideas.
            </Text>
          </View>
        ) : null}
      </View>
      <View style={[styles.history, isCompact && styles.historyCompact]}>
        <HistoryBar stems={stems} />
      </View>
      <View style={styles.selection}>
        <SelectionBar stems={stems} />
      </View>
    </View>
  );
}

function BuyBar({ stems }: { stems: StemMap }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const design = useDesign();
  const savedId = useBuilder((s) => s.savedId);
  const cartLineId = useBuilder((s) => s.cartLineId);
  const inBag = useCart((s) => cartLineId !== null && s.lines.some((l) => l.id === cartLineId));
  const { totalCents } = priceBouquet(design, stems);
  const named = { ...design, name: design.name.trim() || DEFAULT_NAME };

  const save = () => {
    if (design.items.length === 0) return toast('Add a stem before saving.');
    const id = useSavedBouquets.getState().save(named, savedId);
    useBuilder.getState().setSavedId(id);
    toast(savedId ? 'Changes saved' : 'Saved to your bouquets', {
      action: { label: 'See all', onPress: () => router.push('/bouquets') },
    });
  };

  const buy = () => {
    if (checkDesign(design, stems) === 'too-few-blooms') {
      return toast(`A bouquet needs at least ${MIN_BLOOMS} flowers.`);
    }
    const cart = useCart.getState();
    if (inBag && cartLineId) {
      cart.updateBouquet(cartLineId, named);
      router.push('/bag');
      return;
    }
    cart.addBouquet(named);
    toast(`${named.name} is in your bag`, {
      action: { label: 'View bag', onPress: () => router.push('/bag') },
    });
  };

  return (
    <View style={[styles.buy, { paddingBottom: 14 + insets.bottom }]}>
      <IconButton
        icon="bookmark"
        label={savedId ? 'Save changes' : 'Save bouquet'}
        onPress={save}
        size={50}
        style={styles.save}
      />
      <Button
        label={inBag ? 'Update bag' : 'Add to bag'}
        onPress={buy}
        style={styles.fill}
        trailing={
          <AnimatedMoney testID="bouquet-price" variant="label" color="onInk" cents={totalCents} />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minHeight: 0, minWidth: 0 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bench: { flex: 1, flexDirection: 'row', minHeight: 0 },
  stack: { flexDirection: 'column' },
  side: { width: 330 },
  left: { borderRightWidth: 1, borderRightColor: colors.line },
  right: {
    width: 370,
    borderLeftWidth: 1,
    borderLeftColor: colors.line,
    backgroundColor: colors.paper,
  },
  spokenOnly: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
  title: { paddingHorizontal: 16, paddingTop: 20 },
  panel: { padding: 20, gap: 28 },
  stage: { flex: 1, minWidth: 0, minHeight: 0, backgroundColor: colors.surface },
  stageCompact: { height: '47%' },
  sheet: { flex: 1, minHeight: 0, borderTopWidth: 1, borderTopColor: colors.line },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: space.md, paddingTop: 12 },
  canvasRoom: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: {
    position: 'absolute',
    top: '9%',
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: 4,
    pointerEvents: 'none',
  },
  history: { position: 'absolute', top: 14, left: 14 },
  historyCompact: { top: 4, left: 4, right: 4 },
  selection: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  buy: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.paper,
  },
  save: { borderWidth: 1, borderColor: colors.ink },
});
