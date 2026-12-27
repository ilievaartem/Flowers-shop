import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { toStemMap } from '@/features/builder/catalog';
import { isRemote } from '@/lib/supabase';
import { catalogRepository, seedProducts, seedStems } from './repository';

/** Demo mode has its data in the bundle, so pages render complete in the static HTML. */
export const useProducts = () =>
  useQuery({
    queryKey: ['products'],
    queryFn: catalogRepository.listProducts,
    initialData: isRemote ? undefined : seedProducts,
    staleTime: isRemote ? 5 * 60_000 : Infinity,
  });

export function useStems() {
  const query = useQuery({
    queryKey: ['stems'],
    queryFn: catalogRepository.listStems,
    initialData: isRemote ? undefined : seedStems,
    staleTime: isRemote ? 5 * 60_000 : Infinity,
  });
  const map = useMemo(() => toStemMap(query.data ?? []), [query.data]);
  return { ...query, map };
}
