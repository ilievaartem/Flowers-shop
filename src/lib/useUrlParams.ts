import { useLocalSearchParams } from 'expo-router';
import { useSyncExternalStore } from 'react';

type Params = Record<string, string | string[] | undefined>;
const NONE: Params = {};
const never = () => () => undefined;

/** False while static HTML is being hydrated, true from the first client render after that. */
export const useHydrated = (): boolean =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

/**
 * Query params as untrusted strings. Static pages are built without a query string,
 * so params stay empty until hydration has finished to keep both renders the same.
 */
export function useUrlParams(): Params {
  const params = useLocalSearchParams();
  return useHydrated() ? params : NONE;
}

export const firstParam = (value: string | string[] | undefined): string | undefined =>
  Array.isArray(value) ? value[0] : value;
