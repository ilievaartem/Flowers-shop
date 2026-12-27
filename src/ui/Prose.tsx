import { View } from 'react-native';
import { space } from '@/theme/tokens';
import { Text } from './Text';

/** A small titled paragraph or list, used for care notes, delivery and contents. */
export function Detail({
  title,
  children,
}: {
  title: string;
  children: string | readonly string[];
}) {
  return (
    <View style={{ gap: space.sm }}>
      <Text variant="subheading" level={2}>
        {title}
      </Text>
      {typeof children === 'string' ? (
        <Text color="inkSoft">{children}</Text>
      ) : (
        <View role="list">
          {children.map((item) => (
            <Text key={item} role="listitem" color="inkSoft">
              {item}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}
