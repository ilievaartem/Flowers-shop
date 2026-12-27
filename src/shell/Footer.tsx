import { StyleSheet, View } from 'react-native';
import { colors, space } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';
import { Container } from '@/ui/Container';
import { TextLink } from '@/ui/Link';
import { Text } from '@/ui/Text';

const GROUPS = [
  {
    title: 'Flowers',
    links: [
      { href: '/shop?category=bouquets', label: 'Bouquets' },
      { href: '/shop?category=bunches', label: 'Single variety' },
      { href: '/shop?category=dried', label: 'Dried' },
      { href: '/shop?category=plants', label: 'Plants' },
      { href: '/builder', label: 'Make your own' },
    ],
  },
  {
    title: 'You',
    links: [
      { href: '/account', label: 'Account' },
      { href: '/orders', label: 'Orders' },
      { href: '/bouquets', label: 'Your bouquets' },
      { href: '/favorites', label: 'Favorites' },
    ],
  },
] as const;

export function Footer() {
  const { isCompact } = useBreakpoint();
  return (
    <View role="contentinfo" style={styles.footer}>
      <Container style={[styles.inner, isCompact && styles.stack]}>
        <View style={styles.about}>
          <Text variant="heading" color="onInk">
            Anthology
          </Text>
          <Text color="onInk" style={styles.dim}>
            From the Greek anthologia, a gathering of flowers.
          </Text>
          <Text color="onInk" style={styles.dim}>
            14 Orchard Row{'\n'}Monday to Saturday, 9:00 to 18:00
          </Text>
        </View>
        <View style={styles.groups}>
          {GROUPS.map((group) => (
            <View key={group.title} style={styles.group}>
              <Text variant="label" color="onInk" style={styles.dim}>
                {group.title}
              </Text>
              {group.links.map((link) => (
                <TextLink key={link.href} href={link.href} style={styles.link}>
                  {link.label}
                </TextLink>
              ))}
            </View>
          ))}
        </View>
      </Container>
      <Container>
        <View style={styles.legal}>
          <Text variant="small" color="onInk" style={styles.dim}>
            A sample shop. Products, prices and deliveries are examples.
          </Text>
          <TextLink href="/credits" style={[styles.link, styles.small]}>
            Photo credits
          </TextLink>
        </View>
      </Container>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    backgroundColor: colors.ink,
    paddingTop: space.xxl,
    paddingBottom: space.xl,
    marginTop: 'auto',
  },
  inner: { flexDirection: 'row', justifyContent: 'space-between', gap: space.xxl },
  stack: { flexDirection: 'column', gap: space.xl },
  about: { gap: space.md, maxWidth: 340 },
  dim: { opacity: 0.72 },
  groups: { flexDirection: 'row', gap: space.xxl },
  group: { gap: 8, minWidth: 110 },
  link: { color: colors.onInk, textDecorationLine: 'none' },
  small: { fontSize: 14, lineHeight: 20 },
  legal: {
    marginTop: space.xxl,
    paddingTop: space.lg,
    borderTopWidth: 1,
    borderTopColor: 'rgba(248,245,244,0.16)',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: space.md,
  },
});
