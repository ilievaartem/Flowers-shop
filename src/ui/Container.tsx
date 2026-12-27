import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { layout } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';

type Props = { children: ReactNode; maxWidth?: number; style?: StyleProp<ViewStyle> };

export function Container({ children, maxWidth = layout.maxWidth, style }: Props) {
  const { gutter } = useBreakpoint();
  return (
    <View
      style={[
        {
          width: '100%',
          maxWidth: maxWidth + gutter * 2,
          alignSelf: 'center',
          paddingHorizontal: gutter,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
