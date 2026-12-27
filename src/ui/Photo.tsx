import { Image, type ImageContentPosition } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { photo, photoFocus } from '@/features/catalog/images';
import { colors, radius } from '@/theme/tokens';

type Props = {
  name: string;
  alt: string;
  aspect?: number;
  focus?: ImageContentPosition;
  priority?: 'low' | 'normal' | 'high';
  zoomed?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Photo({ name, alt, aspect, focus, priority, zoomed, style }: Props) {
  const image = photo(name);
  return (
    <View
      style={[
        {
          aspectRatio: aspect ?? image.aspect,
          overflow: 'hidden',
          borderRadius: radius.sm,
          backgroundColor: colors.mist,
        },
        style,
      ]}
    >
      <Image
        source={image.source}
        alt={alt}
        contentFit="cover"
        contentPosition={focus ?? photoFocus(name)}
        priority={priority}
        transition={260}
        style={[styles.image, easing, zoomed && styles.zoomed]}
      />
    </View>
  );
}

/** Web only; expo-image has no typed transition styles. */
const easing = { transitionProperty: 'transform', transitionDuration: '700ms' } as object;

const styles = StyleSheet.create({
  image: { width: '100%', height: '100%' },
  zoomed: { transform: [{ scale: 1.035 }] },
});
