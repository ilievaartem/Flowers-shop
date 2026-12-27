import AsyncStorage from '@react-native-async-storage/async-storage';
import type { z } from 'zod';
import { createJSONStorage, type PersistOptions } from 'zustand/middleware';

/**
 * Persist options shared by every store. Hydration is started by the root layout, so static
 * HTML and the first client render agree. Saved data that no longer matches is dropped.
 */
export function persisted<State, Saved>(
  key: string,
  schema: z.ZodType<Saved>,
  pick: (state: State) => Saved,
): PersistOptions<State, Saved> {
  return {
    name: `anthology.${key}`,
    version: 1,
    storage: createJSONStorage(() => AsyncStorage),
    skipHydration: true,
    partialize: pick,
    merge: (saved, current) => {
      if (saved === undefined || saved === null) return current;
      const parsed = schema.safeParse(saved);
      return parsed.success ? { ...current, ...parsed.data } : current;
    },
  };
}

export async function readJson<T>(key: string, schema: z.ZodType<T>, fallback: T): Promise<T> {
  const raw = await AsyncStorage.getItem(`anthology.${key}`);
  if (raw === null) return fallback;
  try {
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : fallback;
  } catch {
    return fallback;
  }
}

export const writeJson = (key: string, value: unknown): Promise<void> =>
  AsyncStorage.setItem(`anthology.${key}`, JSON.stringify(value));

export const removeKey = (key: string): Promise<void> =>
  AsyncStorage.removeItem(`anthology.${key}`);
