import type { PressableStateCallbackType } from 'react-native';

/** react-native-web adds hover and focus to Pressable state; the native types omit them. */
export type Interaction = PressableStateCallbackType & { hovered?: boolean; focused?: boolean };
