import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** A light tap on phones; nothing on the web or where haptics are missing. */
export function tap(): void {
  if (Platform.OS === 'web') return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
}
