import { HankenGrotesk_400Regular } from '@expo-google-fonts/hanken-grotesk/400Regular';
import { HankenGrotesk_500Medium } from '@expo-google-fonts/hanken-grotesk/500Medium';
import { HankenGrotesk_600SemiBold } from '@expo-google-fonts/hanken-grotesk/600SemiBold';
import { LibreCaslonDisplay_400Regular } from '@expo-google-fonts/libre-caslon-display/400Regular';
import { LibreCaslonText_400Regular_Italic } from '@expo-google-fonts/libre-caslon-text/400Regular_Italic';
import { useFonts } from 'expo-font';
import { useEffect } from 'react';
import { startAccountSync } from '@/features/auth/sync';
import { useSession } from '@/features/auth/store';
import { authRepository } from '@/features/auth/repository';
import { useSavedBouquets } from '@/features/builder/savedStore';
import { useBuilder } from '@/features/builder/store';
import { useCart } from '@/features/cart/store';
import { useFavorites } from '@/features/favorites/store';

/** Load fonts, read what the device remembers, and restore the session. */
export function useAppReady(): boolean {
  const [fontsLoaded, fontError] = useFonts({
    HankenGrotesk_400Regular,
    HankenGrotesk_500Medium,
    HankenGrotesk_600SemiBold,
    LibreCaslonDisplay_400Regular,
    LibreCaslonText_400Regular_Italic,
  });
  const restore = useSession((s) => s.restore);
  const userId = useSession((s) => s.user?.id ?? null);

  useEffect(() => {
    void (async () => {
      await Promise.all(
        [useCart, useFavorites, useSavedBouquets, useBuilder].map((store) =>
          store.persist.rehydrate(),
        ),
      );
      // The session comes last so account sync merges with hydrated stores, not empty ones.
      await restore();
    })();
    return authRepository.onSignedOut(() => useSession.setState({ user: null }));
  }, [restore]);

  useEffect(() => (userId === null ? undefined : startAccountSync(userId)), [userId]);

  return fontsLoaded || fontError !== null;
}
