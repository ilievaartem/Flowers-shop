import { z } from 'zod';

export const DELIVERY_METHODS = ['standard', 'morning', 'pickup'] as const;
export type DeliveryMethod = (typeof DELIVERY_METHODS)[number];

export type DeliveryOption = {
  id: DeliveryMethod;
  name: string;
  detail: string;
  priceCents: number;
  slots: readonly string[];
};

export const FREE_DELIVERY_FROM_CENTS = 12000;

/** Mirrors `delivery_price_cents` in supabase/migrations. */
export const DELIVERY_OPTIONS: readonly DeliveryOption[] = [
  {
    id: 'standard',
    name: 'Standard delivery',
    detail: 'By bicycle courier, in a three-hour window',
    priceCents: 900,
    slots: ['10:00-13:00', '13:00-16:00', '16:00-19:00'],
  },
  {
    id: 'morning',
    name: 'Before breakfast',
    detail: 'On the doorstep before the day begins',
    priceCents: 1800,
    slots: ['07:00-09:00'],
  },
  {
    id: 'pickup',
    name: 'Collect from the studio',
    detail: '14 Orchard Row, wrapped and waiting',
    priceCents: 0,
    slots: ['09:00-12:00', '12:00-15:00', '15:00-18:00'],
  },
];

export const deliveryOption = (id: DeliveryMethod): DeliveryOption =>
  DELIVERY_OPTIONS.find((o) => o.id === id) ?? DELIVERY_OPTIONS[0]!;

export function deliveryPriceCents(method: DeliveryMethod, subtotalCents: number): number {
  if (method === 'standard' && subtotalCents >= FREE_DELIVERY_FROM_CENTS) return 0;
  return deliveryOption(method).priceCents;
}

/** Local calendar date as YYYY-MM-DD. `toISOString` would shift the day near midnight. */
export function toDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${String(date.getDate()).padStart(2, '0')}`;
}

export const DELIVERY_CUTOFF_HOUR = 15;
export const DELIVERY_DAYS_AHEAD = 10;

/** Next-day orders close at 15:00. The studio is shut on Sundays. */
export function availableDates(now: Date): Date[] {
  const start = now.getHours() < DELIVERY_CUTOFF_HOUR ? 1 : 2;
  const dates: Date[] = [];
  for (let i = start; dates.length < DELIVERY_DAYS_AHEAD; i++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    if (day.getDay() !== 0) dates.push(day);
  }
  return dates;
}

export const formatDate = (key: string): string =>
  new Date(`${key}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

const text = (label: string, max = 120) =>
  z.string().trim().min(1, `Enter ${label}`).max(max, `Keep ${label} under ${max} characters`);

export const checkoutSchema = z
  .object({
    method: z.enum(DELIVERY_METHODS),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a day'),
    slot: z.string().min(1, 'Choose a time'),
    contactName: text('your name', 80),
    email: z.string().trim().email('Enter an email like name@example.com'),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[\d\s()-]{7,20}$/, 'Enter a phone number the courier can call'),
    recipientName: z.string().trim().max(80),
    street: z.string().trim().max(160),
    city: z.string().trim().max(80),
    postcode: z.string().trim().max(16),
    cardMessage: z.string().trim().max(200, 'Keep the message under 200 characters'),
    courierNote: z.string().trim().max(200, 'Keep the note under 200 characters'),
    payment: z.enum(['card-on-delivery', 'cash-on-delivery']),
  })
  .superRefine((value, ctx) => {
    const require = (path: 'recipientName' | 'street' | 'city' | 'postcode', message: string) => {
      if (!value[path]) ctx.addIssue({ code: 'custom', path: [path], message });
    };
    if (!deliveryOption(value.method).slots.includes(value.slot)) {
      ctx.addIssue({ code: 'custom', path: ['slot'], message: 'Choose a time' });
    }
    if (value.method === 'pickup') return;
    require('recipientName', 'Enter who the flowers are for');
    require('street', 'Enter the street and house number');
    require('city', 'Enter the city');
    require('postcode', 'Enter the postcode');
  });

export type CheckoutForm = z.infer<typeof checkoutSchema>;
export type FieldErrors<T> = Partial<Record<keyof T, string>>;

export function fieldErrors<T>(error: z.ZodError<T>): FieldErrors<T> {
  const errors: FieldErrors<T> = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as keyof T | undefined;
    if (key !== undefined && errors[key] === undefined) errors[key] = issue.message;
  }
  return errors;
}
