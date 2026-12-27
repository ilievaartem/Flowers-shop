import { Link as RouterLink, type LinkProps } from 'expo-router';
import { colors, fonts } from '@/theme/tokens';
import { StyleSheet } from 'react-native';

/** Inline text link. For buttons that navigate use `<RouterLink asChild>` around a Button. */
export function TextLink({ style, ...rest }: LinkProps) {
  return <RouterLink {...rest} style={[styles.link, style]} />;
}

const styles = StyleSheet.create({
  link: {
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 24,
    color: colors.ink,
    textDecorationLine: 'underline',
    textDecorationColor: colors.inkFaint,
  },
});
