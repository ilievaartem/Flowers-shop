import { useSyncExternalStore } from 'react';
import { Dimensions } from 'react-native';

const SERVER_SIZE = { width: 1280, height: 800 };
const subscribe = (notify: () => void) => {
  const sub = Dimensions.addEventListener('change', notify);
  return () => sub.remove();
};
const getWidth = () => Dimensions.get('window').width;
const getHeight = () => Dimensions.get('window').height;

export type Breakpoint = {
  width: number;
  height: number;
  /** Phones and narrow browser windows: bottom tabs, single column. */
  isCompact: boolean;
  isWide: boolean;
  gutter: number;
};

/** Static HTML is rendered at desktop width; the external store keeps hydration consistent. */
export function useBreakpoint(): Breakpoint {
  const width = useSyncExternalStore(subscribe, getWidth, () => SERVER_SIZE.width);
  const height = useSyncExternalStore(subscribe, getHeight, () => SERVER_SIZE.height);
  return {
    width,
    height,
    isCompact: width < 820,
    isWide: width >= 1180,
    gutter: width < 820 ? 20 : width < 1180 ? 32 : 48,
  };
}
