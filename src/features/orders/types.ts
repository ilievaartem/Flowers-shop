import { z } from 'zod';
import { bouquetDesignSchema } from '@/features/builder/schema';
import { DELIVERY_METHODS } from '@/features/checkout/delivery';

export const ORDER_STATUSES = [
  'received',
  'arranging',
  'on-the-way',
  'delivered',
  'cancelled',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const orderSchema = z.object({
  id: z.string(),
  number: z.string(),
  createdAt: z.string(),
  status: z.enum(ORDER_STATUSES),
  lines: z.array(
    z.object({
      title: z.string(),
      detail: z.string(),
      quantity: z.number().int(),
      unitCents: z.number().int(),
      image: z.string().nullable(),
      design: bouquetDesignSchema.nullable(),
    }),
  ),
  subtotalCents: z.number().int(),
  deliveryCents: z.number().int(),
  totalCents: z.number().int(),
  delivery: z.object({
    method: z.enum(DELIVERY_METHODS),
    date: z.string(),
    slot: z.string(),
    contactName: z.string(),
    email: z.string(),
    phone: z.string(),
    recipientName: z.string(),
    street: z.string(),
    city: z.string(),
    postcode: z.string(),
    cardMessage: z.string(),
    courierNote: z.string(),
    payment: z.enum(['card-on-delivery', 'cash-on-delivery']),
  }),
});

export type Order = z.infer<typeof orderSchema>;

export const statusNames: Record<OrderStatus, string> = {
  received: 'Received',
  arranging: 'Being arranged',
  'on-the-way': 'On its way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};
