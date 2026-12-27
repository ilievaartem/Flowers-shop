import * as SecureStore from 'expo-secure-store';

/** SecureStore values are capped near 2 KB, and a session is larger, so split it into chunks. */
const CHUNK = 1800;
const safe = (key: string) => key.replace(/[^\w.-]/g, '_');
const part = (key: string, i: number) => `${safe(key)}.${i}`;

async function chunkCount(key: string): Promise<number> {
  return Number((await SecureStore.getItemAsync(`${safe(key)}.n`)) ?? 0);
}

export const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    const n = await chunkCount(key);
    if (n === 0) return null;
    const parts = await Promise.all(
      Array.from({ length: n }, (_, i) => SecureStore.getItemAsync(part(key, i))),
    );
    return parts.some((p) => p === null) ? null : parts.join('');
  },
  async setItem(key: string, value: string): Promise<void> {
    const before = await chunkCount(key);
    const n = Math.ceil(value.length / CHUNK);
    for (let i = 0; i < n; i++) {
      await SecureStore.setItemAsync(part(key, i), value.slice(i * CHUNK, (i + 1) * CHUNK));
    }
    await SecureStore.setItemAsync(`${safe(key)}.n`, String(n));
    for (let i = n; i < before; i++) await SecureStore.deleteItemAsync(part(key, i));
  },
  async removeItem(key: string): Promise<void> {
    const n = await chunkCount(key);
    await SecureStore.deleteItemAsync(`${safe(key)}.n`);
    for (let i = 0; i < n; i++) await SecureStore.deleteItemAsync(part(key, i));
  },
};
