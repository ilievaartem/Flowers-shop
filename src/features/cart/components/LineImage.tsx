import { StyleSheet, View } from 'react-native';
import { BouquetPreview } from '@/features/builder/scene/BouquetPreview';
import type { BouquetDesign } from '@/features/builder/types';
import { useStems } from '@/features/catalog/queries';
import { colors, radius } from '@/theme/tokens';
import { Photo } from '@/ui/Photo';

type Props = { image: string | null; design: BouquetDesign | null; width: number };

/** Thumbnail for a bag or order line. Decorative: the line title sits beside it. */
export function LineImage({ image, design, width }: Props) {
  const { map } = useStems();
  if (design) {
    return (
      <View style={[styles.plate, { width, height: width / 0.8 }]}>
        <BouquetPreview design={design} stems={map} width={width * 0.92} />
      </View>
    );
  }
  return <Photo name={image ?? 'studio-bench'} alt="" aspect={0.8} style={{ width }} />;
}

const styles = StyleSheet.create({
  plate: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.mist,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
});
