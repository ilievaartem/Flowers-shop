import { Image } from 'expo-image';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { stemImage } from '@/features/catalog/images';
import type { StemMap } from '../catalog';
import { CANVAS } from '../geometry';
import type { BouquetDesign } from '../types';
import { Ribbon, WrapBack, WrapFront } from './Paper';
import { STEM_LENGTH, STEM_WIDTH, lowerStem, seedOf, upperStem, type Segment } from './stemLine';
import { StemBar } from './StemBar';

type Props = {
  design: Pick<BouquetDesign, 'items' | 'wrap' | 'ribbon'>;
  stems: StemMap;
  width: number;
  /** Describe the bouquet for screen readers, or leave out when text beside it already does. */
  label?: string;
};

/** A still bouquet at any size: cart lines, saved bouquets, orders. */
export const BouquetPreview = memo(function BouquetPreview({ design, stems, width, label }: Props) {
  const k = width / CANVAS.width;
  const known = design.items.flatMap((item) => {
    const stem = stems.get(item.stemId);
    if (!stem) return [];
    const { source, aspect } = stemImage(stem.id);
    return [{ item, stem, source, height: stem.width / aspect }];
  });
  const place = (s: Segment) => ({
    width: STEM_WIDTH * k,
    height: STEM_LENGTH * k,
    transform: [
      { translateX: (s.cx - STEM_WIDTH / 2) * k },
      { translateY: (s.cy - STEM_LENGTH / 2) * k },
      { rotate: `${s.angle}rad` },
      { scaleY: s.stretch },
    ],
  });
  return (
    <View
      style={{ width, height: (width * CANVAS.height) / CANVAS.width }}
      {...(label ? { role: 'img' as const, 'aria-label': label } : { 'aria-hidden': true })}
    >
      <View style={styles.layer}>
        <WrapBack wrap={design.wrap} width={width} />
      </View>
      {known.map(({ item, stem, height }) => (
        <View key={item.id} style={styles.layer}>
          <View
            style={[
              styles.layer,
              place(
                upperStem(item, (stem.attach.x - 0.5) * stem.width, (stem.attach.y - 0.5) * height),
              ),
            ]}
          >
            <StemBar color={stem.stemColor} />
          </View>
          <View style={[styles.layer, place(lowerStem(item.x, seedOf(item.id)))]}>
            <StemBar color={stem.stemColor} />
          </View>
        </View>
      ))}
      {known.map(({ item, stem, source, height }) => (
        <Image
          key={item.id}
          source={source}
          alt=""
          contentFit="contain"
          style={{
            position: 'absolute',
            width: stem.width * k,
            height: height * k,
            left: (item.x - stem.width / 2) * k,
            top: (item.y - height / 2) * k,
            transform: [{ rotate: `${item.rotation}deg` }, { scale: item.scale }],
          }}
        />
      ))}
      <View style={styles.layer}>
        <WrapFront wrap={design.wrap} width={width} />
      </View>
      {known.length > 0 ? (
        <View style={styles.layer}>
          <Ribbon ribbon={design.ribbon} width={width} />
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({ layer: { position: 'absolute', left: 0, top: 0 } });
