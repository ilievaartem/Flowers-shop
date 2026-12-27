import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/features/auth/store';
import { ordersRepository } from './repository';
import type { Order } from './types';

const key = (userId: string | null) => ['orders', userId ?? 'guest'] as const;

export function useOrders() {
  const { user, ready } = useSession();
  return useQuery({
    queryKey: key(user?.id ?? null),
    queryFn: () => ordersRepository.list(user?.id ?? null),
    enabled: ready,
  });
}

export function useOrder(id: string) {
  const orders = useOrders();
  return { ...orders, order: orders.data?.find((o) => o.id === id) ?? null };
}

export function usePlaceOrder() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ordersRepository.place,
    onSuccess: (order, input) => {
      client.setQueryData<Order[]>(key(input.userId), (old) => [
        order,
        ...(old ?? []).filter((o) => o.id !== order.id),
      ]);
    },
  });
}
