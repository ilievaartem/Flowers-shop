import { Pressable, StyleSheet, type PressableProps } from 'react-native';
import { Text } from './Text';

type Props = Omit<PressableProps, 'children' | 'style'> & { label: string; small?: boolean };

/** An underlined action that sits inside running content. */
export function TextButton({ label, small, ...rest }: Props) {
  return (
    <Pressable role="button" hitSlop={8} style={styles.hit} {...rest}>
      <Text variant={small ? 'small' : 'label'} style={styles.text}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: { paddingVertical: 6, justifyContent: 'center' },
  text: { textDecorationLine: 'underline' },
});
