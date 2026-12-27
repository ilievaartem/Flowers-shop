import { Children, type ReactNode } from 'react';
import { View } from 'react-native';

type Props = { columns: number; gap: number; rowGap?: number; children: ReactNode };

/** Equal columns without measuring, so static HTML and the first client render agree. */
export function Grid({ columns, gap, rowGap = gap, children }: Props) {
  return (
    <View
      role="list"
      style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -gap / 2, rowGap }}
    >
      {Children.map(children, (child) => (
        <View role="listitem" style={{ width: `${100 / columns}%`, paddingHorizontal: gap / 2 }}>
          {child}
        </View>
      ))}
    </View>
  );
}
