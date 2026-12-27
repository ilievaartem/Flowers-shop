import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { stemImage } from '@/features/catalog/images';
import { formatMoney } from '@/lib/money';
import { colors, radius } from '@/theme/tokens';
import { Chip } from '@/ui/Chip';
import { Grid } from '@/ui/Grid';
import { Icon } from '@/ui/Icon';
import type { Interaction } from '@/ui/interaction';
import { Text } from '@/ui/Text';
import { STEM_KINDS, type StemMap } from '../catalog';
import { MAX_STEMS, countStems } from '../design';
import { priceBouquet } from '../pricing';
import { RECIPES, recipeDesign, surpriseRecipe } from '../recipes';
import { BouquetPreview } from '../scene/BouquetPreview';
import { useBuilder, useDesign } from '../store';
import type { Stem, StemKind } from '../types';
import { useAddStem } from '../useAddStem';

type Tab = StemKind | 'ideas';

export function StemCatalog({ stems, columns }: { stems: StemMap; columns: number }) {
  const design = useDesign();
  const [tab, setTab] = useState<Tab>('focal');
  const counts = useMemo(
    () => new Map(countStems(design.items).map((c) => [c.stemId, c.quantity])),
    [design.items],
  );
  const add = useAddStem(stems);
  const full = design.items.length >= MAX_STEMS;
  return (
    <View style={styles.fill}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        role="radiogroup"
        aria-label="Kind of stem"
        style={styles.tabs}
        contentContainerStyle={styles.tabsInner}
      >
        {STEM_KINDS.map((k) => (
          <Chip
            key={k.id}
            kind="radio"
            label={k.name}
            selected={tab === k.id}
            onPress={() => setTab(k.id)}
          />
        ))}
        <Chip
          kind="radio"
          label="Ideas"
          selected={tab === 'ideas'}
          onPress={() => setTab('ideas')}
        />
      </ScrollView>
      <ScrollView style={styles.fill} contentContainerStyle={styles.list}>
        {tab === 'ideas' ? (
          <Ideas stems={stems} columns={columns} />
        ) : (
          <Grid columns={columns} gap={10}>
            {[...stems.values()]
              .filter((s) => s.kind === tab)
              .map((s) => (
                <StemCard
                  key={s.id}
                  stem={s}
                  count={counts.get(s.id) ?? 0}
                  disabled={full}
                  onPress={() => add(s.id)}
                />
              ))}
          </Grid>
        )}
      </ScrollView>
    </View>
  );
}

type CardProps = { stem: Stem; count: number; disabled: boolean; onPress: () => void };

function StemCard({ stem, count, disabled, onPress }: CardProps) {
  return (
    <Pressable
      role="button"
      testID={`add-${stem.id}`}
      aria-label={`Add ${stem.name}, ${formatMoney(stem.priceCents)}${count ? `. ${count} in bouquet` : ''}`}
      aria-disabled={disabled || undefined}
      onPress={onPress}
      style={(state) => {
        const { pressed, hovered } = state as Interaction;
        return [
          styles.card,
          hovered && styles.cardHover,
          pressed && styles.cardPressed,
          disabled && styles.cardOff,
        ];
      }}
    >
      <Image
        source={stemImage(stem.id).source}
        alt=""
        contentFit="contain"
        style={styles.cardImage}
      />
      <Text variant="label" align="center" numberOfLines={1}>
        {stem.name}
      </Text>
      <Text variant="small" color="inkSoft" align="center">
        {formatMoney(stem.priceCents)}
      </Text>
      {count > 0 ? (
        <View style={styles.count}>
          <Text variant="small" color="onInk" style={styles.countText}>
            {count}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function Ideas({ stems, columns }: { stems: StemMap; columns: number }) {
  const applyRecipe = useBuilder((s) => s.applyRecipe);
  const ideas = useMemo(
    () => RECIPES.map((r) => ({ recipe: r, design: recipeDesign(r, stems) })),
    [stems],
  );
  return (
    <Grid columns={columns} gap={10}>
      {[
        ...ideas.map(({ recipe, design }) => (
          <Pressable
            key={recipe.id}
            role="button"
            aria-label={`Start from ${recipe.name}, ${formatMoney(priceBouquet(design, stems).totalCents)}`}
            onPress={() => applyRecipe(recipe, stems)}
            style={(state) => [styles.card, (state as Interaction).hovered && styles.cardHover]}
          >
            <BouquetPreview design={design} stems={stems} width={92} />
            <Text variant="label" align="center">
              {recipe.name}
            </Text>
            <Text variant="small" color="inkSoft">
              {formatMoney(priceBouquet(design, stems).totalCents)}
            </Text>
          </Pressable>
        )),
        <Pressable
          key="surprise"
          role="button"
          aria-label="Surprise me"
          onPress={() => applyRecipe(surpriseRecipe(), stems)}
          style={(state) => [
            styles.card,
            styles.surprise,
            (state as Interaction).hovered && styles.cardHover,
          ]}
        >
          <Icon name="shuffle" size={26} />
          <Text variant="label" align="center">
            Surprise me
          </Text>
        </Pressable>,
      ]}
    </Grid>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minHeight: 0 },
  tabs: { flexGrow: 0, flexShrink: 0 },
  tabsInner: { gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  list: { paddingHorizontal: 16, paddingBottom: 24 },
  card: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    borderRadius: radius.md,
    paddingTop: 10,
    paddingBottom: 10,
    paddingHorizontal: 6,
    minHeight: 148,
  },
  cardHover: { backgroundColor: colors.mist },
  cardPressed: { transform: [{ scale: 0.96 }] },
  cardOff: { opacity: 0.4 },
  cardImage: { width: '86%', height: 92, marginBottom: 6 },
  count: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.sweetpeaDeep,
  },
  countText: { fontSize: 12.5, lineHeight: 16 },
  surprise: { justifyContent: 'center', gap: 12 },
});
