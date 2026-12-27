import { useMemo } from 'react';
import { useSession } from '@/features/auth/store';
import { useProducts, useStems } from '@/features/catalog/queries';
import { priceCart, type PricedCart } from './pricing';
import { useCart } from './store';

type Result = {
  /** Null while the saved bag or the catalog is still loading. */
  cart: PricedCart | null;
  error: unknown;
  refetch: () => void;
};

export function usePricedCart(): Result {
  const lines = useCart((s) => s.lines);
  const ready = useSession((s) => s.ready);
  const products = useProducts();
  const stems = useStems();
  const cart = useMemo(
    () =>
      ready && products.data && stems.data ? priceCart(lines, products.data, stems.map) : null,
    [ready, lines, products.data, stems.data, stems.map],
  );
  return {
    cart,
    error: products.error ?? stems.error,
    refetch: () => {
      void products.refetch();
      void stems.refetch();
    },
  };
}
