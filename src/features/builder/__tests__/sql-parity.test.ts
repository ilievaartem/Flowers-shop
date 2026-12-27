import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DELIVERY_OPTIONS, FREE_DELIVERY_FROM_CENTS } from '@/features/checkout/delivery';
import { RIBBONS, WRAPS } from '../catalog';
import { MAX_STEMS } from '../design';
import { TYING_FEE_CENTS } from '../pricing';

const dir = join(process.cwd(), 'supabase');
const sql =
  readdirSync(join(dir, 'migrations'))
    .map((f) => readFileSync(join(dir, 'migrations', f), 'utf8'))
    .join('\n') + readFileSync(join(dir, 'seed.sql'), 'utf8');

/** The server recomputes every price. These numbers must be the same on both sides. */
describe('prices in SQL match the app', () => {
  it.each([...WRAPS, ...RIBBONS].map((o) => [o.id, o.priceCents]))('%s costs %i', (id, cents) => {
    expect(sql).toMatch(new RegExp(`'${id}'\\D{0,20}\\b${cents}\\b`));
  });

  it('agrees on the tying fee, free delivery and the stem limit', () => {
    for (const n of [TYING_FEE_CENTS, FREE_DELIVERY_FROM_CENTS, MAX_STEMS]) {
      expect(sql).toMatch(new RegExp(`\\b${n}\\b`));
    }
    for (const o of DELIVERY_OPTIONS)
      expect(sql).toMatch(new RegExp(`'${o.id}'[^;]*?\\b${o.priceCents}\\b`));
  });
});
