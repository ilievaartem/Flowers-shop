import { PressLink } from '@/ui/PressLink';
import { usePathname } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, layout } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';
import { Icon } from '@/ui/Icon';
import { Text } from '@/ui/Text';
import { hidesTabs, isActive, tabs } from './navigation';

export function TabBar() {
  const { isCompact } = useBreakpoint();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  if (!isCompact || hidesTabs(pathname)) return null;
  return (
    <View
      role="navigation"
      aria-label="Main"
      style={[styles.bar, { paddingBottom: insets.bottom }]}
    >
      {tabs.map(({ href, label, icon }) => {
        const active = isActive(pathname, href);
        const color = active ? colors.ink : colors.inkFaint;
        return (
          <PressLink
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            style={styles.tab}
          >
            <Icon name={icon} size={21} color={color} />
            <Text style={[styles.label, { color }]}>{label}</Text>
          </PressLink>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.paper,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  tab: {
    flex: 1,
    height: layout.tabBarHeight,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  label: { fontFamily: fonts.medium, fontSize: 11.5, lineHeight: 14 },
});
