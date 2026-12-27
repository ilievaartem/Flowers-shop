import { usePathname } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useToast } from '@/lib/toast';
import { colors, layout, radius, space } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';
import { Text } from './Text';

export function ToastHost() {
  const { toast, dismiss } = useToast();
  const insets = useSafeAreaInsets();
  const { isCompact } = useBreakpoint();
  // Clear of the tab bar on phones, and of the flower tools at the foot of the bouquet builder.
  const overBuilder = usePathname() === '/builder';
  const lift = isCompact ? layout.tabBarHeight + 24 : overBuilder ? 80 : 32;

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(dismiss, toast.action ? 6000 : 3500);
    return () => clearTimeout(timer);
  }, [toast, dismiss]);

  if (!toast) return null;
  return (
    <Animated.View
      key={toast.id}
      entering={FadeInDown.duration(220)}
      exiting={FadeOutDown.duration(160)}
      role={toast.tone === 'error' ? 'alert' : 'status'}
      aria-live="polite"
      style={[
        styles.toast,
        { bottom: insets.bottom + lift },
        toast.tone === 'error' && styles.error,
      ]}
    >
      <Text variant="small" color="onInk" style={styles.message}>
        {toast.message}
      </Text>
      {toast.action ? (
        <Pressable
          role="button"
          hitSlop={12}
          onPress={() => {
            toast.action?.onPress();
            dismiss();
          }}
        >
          <Text variant="label" style={styles.action}>
            {toast.action.label}
          </Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: 480,
    marginHorizontal: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
    boxShadow: '0 10px 30px rgba(44, 28, 43, 0.25)',
  },
  error: { backgroundColor: colors.danger },
  message: { flexShrink: 1 },
  action: { color: colors.butter },
});
