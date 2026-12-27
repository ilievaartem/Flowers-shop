import { PressLink } from '@/ui/PressLink';
import { Link, usePathname, useRouter, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCart } from '@/features/cart/store';
import { useSession } from '@/features/auth/store';
import { colors, layout, radius, space } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';
import { Icon, type IconName } from '@/ui/Icon';
import { IconButton } from '@/ui/IconButton';
import type { Interaction } from '@/ui/interaction';
import { Text } from '@/ui/Text';
import { hidesTabs, isActive, tabs } from './navigation';
import { Wordmark } from './Wordmark';

const NAV: { href: Href; label: string }[] = [
  { href: '/shop', label: 'Shop' },
  { href: '/builder', label: 'Make a bouquet' },
  { href: '/shop?category=plants', label: 'Plants' },
];

function BagLink() {
  const count = useCart((s) => s.lines.reduce((n, l) => n + l.quantity, 0));
  return (
    <PressLink
      href="/bag"

      aria-label={count === 0 ? 'Bag, empty' : `Bag, ${count} ${count === 1 ? 'item' : 'items'}`}
      style={(state) => [styles.bag, (state as Interaction).hovered && styles.bagHover]}
    >
      <Icon name="shopping-bag" size={18} />
      <Text variant="label">Bag</Text>
      {count > 0 ? (
        <View style={styles.count}>
          <Text variant="small" color="onInk" style={styles.countText}>
            {count}
          </Text>
        </View>
      ) : null}
    </PressLink>
  );
}

const IconLink = ({ href, label, icon }: { href: Href; label: string; icon: IconName }) => (
  <Link href={href} asChild>
    <IconButton role="link" label={label} icon={icon} />
  </Link>
);

export function Header() {
  const { isCompact, gutter } = useBreakpoint();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const router = useRouter();
  const signedIn = useSession((s) => s.user !== null);
  // Screens without the tab bar need a way out: iPhones have no system back button.
  const nested = isCompact && (hidesTabs(pathname) || !tabs.some((t) => t.href === pathname));

  return (
    <View role="banner" style={[styles.header, { paddingTop: insets.top }]}>
      <View
        style={[
          styles.row,
          { paddingHorizontal: gutter, height: isCompact ? 60 : layout.headerHeight },
        ]}
      >
        <View style={styles.side}>
          {nested ? (
            <IconButton
              icon="arrow-left"
              label="Back"
              style={styles.back}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/shop'))}
            />
          ) : null}
          <Wordmark />
        </View>
        {isCompact ? null : (
          <View role="navigation" aria-label="Main" style={styles.nav}>
            {NAV.map(({ href, label }) => (
              <PressLink key={label} href={href} style={styles.navItem}>
                {(state) => (
                  <Text
                    variant="label"
                    style={[
                      styles.navText,
                      ((state as Interaction).hovered ||
                        (label !== 'Plants' && isActive(pathname, String(href)))) &&
                        styles.navOn,
                    ]}
                  >
                    {label}
                  </Text>
                )}
              </PressLink>
            ))}
          </View>
        )}
        <View style={[styles.side, styles.end]}>
          {isCompact ? null : (
            <>
              <IconLink href="/shop?focus=search" label="Search" icon="search" />
              <IconLink href="/favorites" label="Favorites" icon="heart" />
              <IconLink
                href={signedIn ? '/account' : '/sign-in'}
                label={signedIn ? 'Your account' : 'Sign in'}
                icon="user"
              />
            </>
          )}
          <BagLink />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.paper,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    zIndex: 10,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  side: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.xs },
  end: { justifyContent: 'flex-end' },
  back: { marginLeft: -12 },
  nav: { flexDirection: 'row', gap: space.xl },
  navItem: { paddingVertical: 12 },
  navText: { paddingBottom: 3, borderBottomWidth: 1, borderBottomColor: 'transparent' },
  navOn: { borderBottomColor: colors.ink },
  bag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    marginRight: -14,
  },
  bagHover: { backgroundColor: colors.mist },
  count: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.sweetpeaDeep,
  },
  countText: { fontSize: 12, lineHeight: 16 },
});
