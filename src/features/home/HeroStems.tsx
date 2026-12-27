import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { StemBar } from '@/features/builder/scene/StemBar';
import { useBuilder } from '@/features/builder/store';
import type { Stem } from '@/features/builder/types';
import { stemImage } from '@/features/catalog/images';
import { useStems } from '@/features/catalog/queries';
import { formatMoney } from '@/lib/money';
import { colors, space } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';
import { Text } from '@/ui/Text';

/** Stem id and how tall it stands, as a share of the row. */
const ROW: readonly [string, number][] = [
  ['stargazer-lily', 0.9],
  ['flame-tulip', 0.66],
  ['coral-peony', 0.82],
  ['billy-button', 0.58],
  ['bearded-iris', 1],
  ['garden-rose', 0.7],
  ['violet-daisy', 0.86],
  ['sunflower', 0.96],
];

/** The shop window: real stems standing in a row. Pressing one starts a bouquet with it. */
export function HeroStems() {
  const { width, height, isCompact, gutter } = useBreakpoint();
  const { map } = useStems();
  const tall = isCompact ? 250 : Math.max(280, Math.min(430, height - 400));
  const stems = ROW.flatMap(([id, reach]) => {
    const stem = map.get(id);
    return stem ? [{ stem, reach }] : [];
  });
  const row = stems.map(({ stem, reach }, i) => (
    <Specimen
      key={stem.id}
      stem={stem}
      index={i}
      row={tall}
      reach={reach}
      size={isCompact ? 0.5 : width < 1180 ? 0.5 : 0.68}
      style={isCompact ? styles.narrow : styles.wide}
    />
  ));
  if (!isCompact) return <View style={styles.row}>{row}</View>;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -gutter }}
      contentContainerStyle={{ paddingHorizontal: gutter - 8 }}
    >
      {row}
    </ScrollView>
  );
}

type SpecimenProps = {
  stem: Stem;
  index: number;
  row: number;
  reach: number;
  size: number;
  style: object;
};

const STALK = 5;

function Specimen({ stem, index, row, reach, size, style }: SpecimenProps) {
  const router = useRouter();
  const still = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const { source, aspect } = stemImage(stem.id);
  const width = stem.width * size;
  const height = width / aspect;
  const tall = row * reach;

  const grown = useSharedValue(still ? 1 : 0);
  const lean = useSharedValue(0);
  useEffect(() => {
    grown.set(
      withDelay(index * 80, withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) })),
    );
  }, [grown, index]);
  useEffect(() => {
    lean.set(withTiming(hovered && !still ? 1 : 0, { duration: 260 }));
  }, [hovered, lean, still]);

  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - grown.value) * tall }] }));
  const nod = useAnimatedStyle(() => ({
    transform: [{ rotate: `${lean.value * (index % 2 ? -3 : 3)}deg` }],
    transformOrigin: 'bottom',
  }));

  return (
    <Pressable
      role="button"
      aria-label={`Start a bouquet with ${stem.name}, ${formatMoney(stem.priceCents)}`}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onPress={() => {
        useBuilder.getState().addStem(stem.id, new Map([[stem.id, stem]]));
        router.push('/builder');
      }}
      style={style}
    >
      <View style={[styles.window, { height: row }]}>
        <Animated.View style={[{ width, height: tall }, rise]}>
          <Animated.View style={[styles.fill, nod]}>
            <View
              style={{
                position: 'absolute',
                left: width * stem.attach.x - STALK / 2,
                top: height * stem.attach.y,
                bottom: 0,
                width: STALK,
              }}
            >
              <StemBar color={stem.stemColor} />
            </View>
            <Image
              source={source}
              alt=""
              contentFit="contain"
              priority="high"
              style={{ width, height }}
            />
          </Animated.View>
        </Animated.View>
      </View>
      <View style={styles.label}>
        <Text variant="label" style={hovered && styles.underline}>
          {stem.name}
        </Text>
        <Text variant="latin" color="inkSoft" numberOfLines={1}>
          {stem.latin}
        </Text>
        <Text variant="small">{formatMoney(stem.priceCents)}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  wide: { flex: 1, minWidth: 0 },
  narrow: { width: 138 },
  window: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'flex-end',
    borderBottomWidth: 1,
    borderBottomColor: colors.ink,
  },
  fill: { width: '100%', height: '100%' },
  label: { paddingTop: 14, paddingHorizontal: space.sm },
  underline: { textDecorationLine: 'underline' },
});
