import {
  availableDates,
  checkoutSchema,
  deliveryPriceCents,
  fieldErrors,
  toDateKey,
  type CheckoutForm,
} from '../delivery';

const form: CheckoutForm = {
  method: 'standard',
  date: '2027-01-05',
  slot: '10:00-13:00',
  contactName: 'Sam Reed',
  email: 'sam@example.com',
  phone: '+1 555 123 4567',
  recipientName: 'Ada Moss',
  street: '5 Elm Street',
  city: 'Portland',
  postcode: '97201',
  cardMessage: '',
  courierNote: '',
  payment: 'card-on-delivery',
};
const errorsOf = (patch: Partial<CheckoutForm>) => {
  const result = checkoutSchema.safeParse({ ...form, ...patch });
  return result.success ? {} : fieldErrors<CheckoutForm>(result.error);
};

describe('delivery days', () => {
  it('offers tomorrow before the cutoff and the day after once it has passed', () => {
    expect(toDateKey(availableDates(new Date(2027, 0, 4, 14, 59))[0]!)).toBe('2027-01-05');
    expect(toDateKey(availableDates(new Date(2027, 0, 4, 15, 0))[0]!)).toBe('2027-01-06');
  });

  it('skips Sundays and crosses month ends', () => {
    const dates = availableDates(new Date(2027, 0, 29, 9));
    expect(dates).toHaveLength(10);
    expect(dates.some((d) => d.getDay() === 0)).toBe(false);
    expect(toDateKey(dates[1]!)).toBe('2027-02-01');
  });
});

describe('delivery price', () => {
  it('is free for standard delivery from $120 only', () => {
    expect(deliveryPriceCents('standard', 11999)).toBe(900);
    expect(deliveryPriceCents('standard', 12000)).toBe(0);
    expect(deliveryPriceCents('morning', 50000)).toBe(1800);
    expect(deliveryPriceCents('pickup', 100)).toBe(0);
  });
});

describe('checkout form', () => {
  it('accepts a complete order', () => expect(errorsOf({})).toEqual({}));

  it('needs an address for delivery but not for pickup', () => {
    const blank = { recipientName: '', street: ' ', city: '', postcode: '' };
    expect(Object.keys(errorsOf(blank)).sort()).toEqual([
      'city',
      'postcode',
      'recipientName',
      'street',
    ]);
    expect(errorsOf({ ...blank, method: 'pickup', slot: '09:00-12:00' })).toEqual({});
  });

  it('rejects a time that belongs to another method', () => {
    expect(errorsOf({ method: 'morning' })).toEqual({ slot: 'Choose a time' });
  });

  it('explains what is wrong with contact details', () => {
    expect(
      Object.keys(errorsOf({ email: 'sam@', phone: 'call me', contactName: '' })).sort(),
    ).toEqual(['contactName', 'email', 'phone']);
  });
});
