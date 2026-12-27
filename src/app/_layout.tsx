import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TabBar } from '@/shell/TabBar';
import { useAppReady } from '@/shell/useAppReady';
import { colors } from '@/theme/tokens';
import { ToastHost } from '@/ui/ToastHost';

if (Platform.OS !== 'web') void SplashScreen.preventAutoHideAsync();

export { ErrorBoundary } from '@/shell/ErrorScreen';

export default function RootLayout() {
  const ready = useAppReady();
  const [client] = useState(
    () =>
      new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } }),
  );

  useEffect(() => {
    if (!ready) return;
    if (Platform.OS === 'web') document.documentElement.classList.add('ready');
    else void SplashScreen.hideAsync();
  }, [ready]);

  // The web renders straight away with fallback fonts; devices wait behind the splash screen.
  if (!ready && Platform.OS !== 'web') return null;

  return (
    <QueryClientProvider client={client}>
      <SafeAreaProvider>
        <GestureHandlerRootView style={styles.root}>
          <StatusBar style="dark" />
          <View style={styles.root}>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.paper },
                animation: Platform.OS === 'web' ? 'none' : 'default',
              }}
            />
          </View>
          <TabBar />
          <ToastHost />
        </GestureHandlerRootView>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.paper } });
