import { Link } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from '@/ui/Text';
import { fonts } from '@/theme/tokens';

export function Wordmark({ color = 'ink' as 'ink' | 'onInk' }) {
  return (
    <Link href="/" asChild>
      <Pressable role="link" aria-label="Anthology, home" hitSlop={10}>
        <Text color={color} style={styles.mark}>
          Anthology
        </Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  mark: { fontFamily: fonts.display, fontSize: 27, lineHeight: 34, letterSpacing: -0.6 },
});
