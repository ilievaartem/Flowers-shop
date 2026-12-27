import { z } from 'zod';
import { useSavedBouquets } from '@/features/builder/savedStore';
import { bouquetDesignSchema } from '@/features/builder/schema';
import type { SavedBouquet } from '@/features/builder/types';
import { useFavorites } from '@/features/favorites/store';
import { requireSupabase, isRemote } from '@/lib/supabase';

const favoriteRows = z.array(z.object({ product_id: z.string() }));
const bouquetRows = z.array(
  z
    .object({ id: z.string(), design: bouquetDesignSchema, updated_at: z.string() })
    .transform((r): SavedBouquet => ({ id: r.id, design: r.design, updatedAt: r.updated_at })),
);

/** Union of both lists, keeping whichever copy of a bouquet was edited last. */
export function mergeBouquets(
  a: readonly SavedBouquet[],
  b: readonly SavedBouquet[],
): SavedBouquet[] {
  const byId = new Map<string, SavedBouquet>();
  for (const item of [...a, ...b]) {
    const seen = byId.get(item.id);
    if (!seen || Date.parse(item.updatedAt) > Date.parse(seen.updatedAt)) byId.set(item.id, item);
  }
  return [...byId.values()].sort((x, y) => Date.parse(y.updatedAt) - Date.parse(x.updatedAt));
}

async function pushFavorites(userId: string, before: readonly string[], after: readonly string[]) {
  const db = requireSupabase();
  const added = after.filter((id) => !before.includes(id));
  const removed = before.filter((id) => !after.includes(id));
  if (added.length) {
    const { error } = await db
      .from('favorites')
      .upsert(added.map((product_id) => ({ user_id: userId, product_id })));
    if (error) throw error;
  }
  if (removed.length) {
    const { error } = await db
      .from('favorites')
      .delete()
      .eq('user_id', userId)
      .in('product_id', removed);
    if (error) throw error;
  }
}

async function pushBouquets(
  userId: string,
  before: readonly SavedBouquet[],
  after: readonly SavedBouquet[],
) {
  const db = requireSupabase();
  const changed = after.filter((b) => !before.includes(b));
  const removed = before.filter((b) => !after.some((a) => a.id === b.id)).map((b) => b.id);
  if (changed.length) {
    const { error } = await db.from('saved_bouquets').upsert(
      changed.map((b) => ({
        id: b.id,
        user_id: userId,
        design: b.design,
        updated_at: b.updatedAt,
      })),
    );
    if (error) throw error;
  }
  if (removed.length) {
    const { error } = await db.from('saved_bouquets').delete().in('id', removed);
    if (error) throw error;
  }
}

const report = (error: unknown) => console.warn('Could not sync your account', error);

/**
 * Merge what this device has with the account, then mirror every later change.
 * Returns a function that stops mirroring.
 */
export function startAccountSync(userId: string): () => void {
  if (!isRemote) return () => undefined;
  let stopped = false;
  const unsubscribe: (() => void)[] = [];

  void (async () => {
    const db = requireSupabase();
    const [favorites, bouquets] = await Promise.all([
      db.from('favorites').select('product_id').order('created_at', { ascending: false }),
      db.from('saved_bouquets').select('id, design, updated_at'),
    ]);
    if (favorites.error) throw favorites.error;
    if (bouquets.error) throw bouquets.error;
    if (stopped) return;

    const remoteIds = favoriteRows.parse(favorites.data).map((r) => r.product_id);
    const ids = [...new Set([...useFavorites.getState().ids, ...remoteIds])];
    const remoteBouquets = bouquetRows.parse(bouquets.data);
    const merged = mergeBouquets(remoteBouquets, useSavedBouquets.getState().bouquets);
    useFavorites.getState().replace(ids);
    useSavedBouquets.getState().replace(merged);
    await Promise.all([
      pushFavorites(userId, remoteIds, ids),
      pushBouquets(userId, remoteBouquets, merged),
    ]);
    if (stopped) return;

    unsubscribe.push(
      useFavorites.subscribe((s, prev) => {
        if (s.ids !== prev.ids) pushFavorites(userId, prev.ids, s.ids).catch(report);
      }),
      useSavedBouquets.subscribe((s, prev) => {
        if (s.bouquets !== prev.bouquets) {
          pushBouquets(userId, prev.bouquets, s.bouquets).catch(report);
        }
      }),
    );
  })().catch(report);

  return () => {
    stopped = true;
    unsubscribe.forEach((fn) => fn());
    // The account keeps its own copy; leave nothing behind for the next person on this device.
    useFavorites.getState().replace([]);
    useSavedBouquets.getState().replace([]);
  };
}
