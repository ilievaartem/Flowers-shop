import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { placeItem } from '@/features/builder/design';
import { priceBouquet } from '@/features/builder/pricing';
import { RECIPES, recipeDesign } from '@/features/builder/recipes';
import { BouquetPreview } from '@/features/builder/scene/BouquetPreview';
import { EditorCanvas } from '@/features/builder/scene/EditorCanvas';
import { useBuilder } from '@/features/builder/store';
import type { BouquetDesign } from '@/features/builder/types';
import { useStems } from '@/features/catalog/queries';
import { createId } from '@/lib/id';
import { useHydrated } from '@/lib/useUrlParams';
import { colors, space } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';
import { AnimatedMoney } from '@/ui/AnimatedMoney';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { Container } from '@/ui/Container';
import { Text } from '@/ui/Text';

/** A working bouquet on the home page. With a mouse, its flowers can already be moved. */
export function BuilderPitch() {
  const { width, isCompact, isWide } = useBreakpoint();
  const router = useRouter();
  const hydrated = useHydrated();
  const { map: stems, data } = useStems();
  const [recipe, setRecipe] = useState(RECIPES[0]!);
  const [edited, setEdited] = useState<BouquetDesign | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  if (!data) return null;

  const design = edited ?? recipeDesign(recipe, stems);
  const canvas = isCompact ? Math.min(width - 40, 400) : isWide ? 500 : 380;
  const open = () => {
    useBuilder.getState().load({
      ...design,
      items: design.items.map((i) => ({ ...i, id: createId() })),
    });
    router.push('/builder');
  };

  return (
    <View style={styles.band}>
      <Container style={[styles.row, isCompact && styles.stack]}>
        <View style={[styles.text, !isCompact && { flex: 1 }]}>
          <Text variant="title" level={2}>
            Make one nobody else has
          </Text>
          <Text variant="lead">
            Choose every stem, then drag, turn and size each flower until it looks right. The price
            follows along, and we tie it exactly as you left it.
          </Text>
          <View role="radiogroup" aria-label="Starting points" style={styles.chips}>
            {RECIPES.map((r) => (
              <Chip
                key={r.id}
                kind="radio"
                label={r.name}
                selected={r.id === recipe.id}
                onPress={() => {
                  setRecipe(r);
                  setEdited(null);
                  setSelectedId(null);
                }}
              />
            ))}
          </View>
          <Button
            label="Continue with this one"
            onPress={open}
            style={styles.cta}
            trailing={
              <AnimatedMoney
                variant="label"
                color="onInk"
                cents={priceBouquet(design, stems).totalCents}
              />
            }
          />
        </View>
        <View style={[styles.canvas, !isCompact && { flex: 1 }]}>
          {isCompact || !hydrated ? (
            <BouquetPreview
              design={design}
              stems={stems}
              width={canvas}
              label={`${recipe.name} bouquet`}
            />
          ) : (
            <EditorCanvas
              design={design}
              stems={stems}
              width={canvas}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onPlace={(id, next) => setEdited(placeItem(design, id, next))}
            />
          )}
        </View>
      </Container>
    </View>
  );
}

const styles = StyleSheet.create({
  band: { backgroundColor: colors.lilac, paddingVertical: space.xxl },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xxl },
  stack: { flexDirection: 'column', gap: space.xl },
  text: { gap: space.lg, width: '100%' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cta: { alignSelf: 'flex-start', minWidth: 300 },
  canvas: { alignItems: 'center' },
});
