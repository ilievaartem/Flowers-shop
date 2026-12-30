import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const box = async (page: Page, id: string) => {
  const b = await page.getByTestId(id).first().boundingBox();
  if (!b) throw new Error(`${id} is not on screen`);
  return { ...b, cx: b.x + b.width / 2, cy: b.y + b.height / 2 };
};
/** Lets the page draw. Counting frames, not time, still works when a busy machine freezes the page. */
const frames = (page: Page, count: number) =>
  page.evaluate(
    (left) =>
      new Promise<void>((done) => {
        const next = () => (left-- > 0 ? requestAnimationFrame(next) : done());
        next();
      }),
    count,
  );
/** Wait until the flower has finished gliding: three readings in a row, frames apart, that agree. */
const settled = async (page: Page, id: string) => {
  let last = await box(page, id);
  let agreed = 0;
  await expect(async () => {
    await frames(page, 8);
    const next = await box(page, id);
    const moved =
      Math.abs(next.cx - last.cx) + Math.abs(next.cy - last.cy) + Math.abs(next.width - last.width);
    last = next;
    agreed = moved < 0.5 ? agreed + 1 : 0;
    expect(agreed).toBeGreaterThanOrEqual(2);
  }).toPass({ intervals: [0], timeout: 15_000 });
  return last;
};
const drag = async (page: Page, from: { cx: number; cy: number }, dx: number, dy: number) => {
  await page.mouse.move(from.cx, from.cy);
  await page.mouse.down();
  await page.mouse.move(from.cx + dx / 2, from.cy + dy / 2, { steps: 6 });
  await page.mouse.move(from.cx + dx, from.cy + dy, { steps: 6 });
  await page.mouse.up();
};
const showPanel = async (page: Page, name: string) => {
  const tab = page.getByRole('radio', { name, exact: true });
  if ((page.viewportSize()?.width ?? 0) < 900) await tab.click();
};
const price = (page: Page) => page.getByTestId('bouquet-price');

test.beforeEach(async ({ page }) => {
  await page.goto('/builder');
  await expect(page.getByText('Add your first stem')).toBeVisible();
});

test('drags, turns and resizes a flower, then undoes each step', async ({ page }) => {
  await page.getByTestId('add-red-rose').click();
  const flower = 'flower-red-rose';
  const start = await settled(page, flower);

  await drag(page, start, -50, 30);
  const moved = await settled(page, flower);
  expect(moved.cx - start.cx).toBeCloseTo(-50, -1);
  expect(moved.cy - start.cy).toBeCloseTo(30, -1);

  await expect(page.getByTestId('selection')).toBeVisible();
  await drag(page, await box(page, 'resize-handle'), 25, 25);
  const resized = await settled(page, flower);
  expect(resized.width).toBeGreaterThan(moved.width + 5);

  const angle = () =>
    page.getByTestId(flower).evaluate((el) => {
      const m = new DOMMatrix(getComputedStyle(el).transform);
      return (Math.atan2(m.b, m.a) * 180) / Math.PI;
    });
  const before = await angle();
  await drag(page, await box(page, 'rotate-handle'), 60, 30);
  await settled(page, flower);
  expect(Math.abs((await angle()) - before)).toBeGreaterThan(15);

  const undo = page.getByRole('button', { name: 'Undo' }).first();
  await undo.click();
  await undo.click();
  await undo.click();
  const back = await settled(page, flower);
  expect(back.cx).toBeCloseTo(start.cx, -1);
  await undo.click();
  await expect(page.getByTestId(flower)).toHaveCount(0);
  await page.getByRole('button', { name: 'Redo' }).click();
  await expect(page.getByTestId(flower)).toHaveCount(1);
});

test('duplicates and removes, and the price follows', async ({ page }) => {
  await page.getByTestId('add-red-rose').click();
  const at = await settled(page, 'flower-red-rose');
  const one = await price(page).textContent();
  await page.mouse.click(at.cx, at.cy);
  await page.getByRole('button', { name: 'Duplicate Red rose' }).click();
  await expect(page.getByTestId('flower-red-rose')).toHaveCount(2);
  await expect(price(page)).not.toHaveText(one!);
  await page.getByRole('button', { name: 'Remove this Red rose' }).click();
  await expect(page.getByTestId('flower-red-rose')).toHaveCount(1);
  await expect(price(page)).toHaveText(one!);
});

test('will not sell a bouquet with too few flowers', async ({ page }) => {
  await page.getByTestId('add-red-rose').click();
  await page.getByRole('button', { name: /Add to bag/ }).click();
  await expect(page.getByText('A bouquet needs at least 3 flowers.')).toBeVisible();
});

test('saves a bouquet, edits it and updates it in the bag', async ({ page }) => {
  await page.getByRole('radio', { name: 'Ideas' }).click();
  await page.getByRole('button', { name: /Start from After dark/ }).click();
  await expect(price(page)).toHaveText('$80.20');
  await showPanel(page, 'Bouquet');
  await page.getByRole('textbox', { name: 'Name' }).fill('For Ada');
  await page.getByRole('button', { name: 'Save bouquet' }).click();
  await page.getByRole('button', { name: /Add to bag/ }).click();

  await page.goto('/bouquets');
  await expect(page.getByText('For Ada')).toBeVisible();

  await page.goto('/bag');
  await expect(page.getByText('$80.20').first()).toBeVisible();
  await page
    .getByRole('link', { name: 'Edit bouquet' })
    .or(page.getByRole('button', { name: 'Edit bouquet' }))
    .click();
  await showPanel(page, 'Wrapping');
  await page
    .getByRole('radio', { name: 'Kraft, $4.00' })
    .or(page.getByLabel('Kraft, $4.00'))
    .first()
    .click();
  await page.getByRole('button', { name: /Update bag/ }).click();
  await expect(page).toHaveURL(/\/bag/);
  await expect(page.getByText('$77.20').filter({ visible: true }).first()).toBeVisible();
});

test('keeps the work in progress after a reload', async ({ page }) => {
  await page.getByTestId('add-red-rose').click();
  await expect(page.getByTestId('flower-red-rose')).toHaveCount(1);
  await page.reload();
  await expect(page.getByTestId('flower-red-rose')).toHaveCount(1);
});

test('works from the keyboard', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones have no keyboard');
  await page.getByTestId('add-red-rose').click();
  const at = await settled(page, 'flower-red-rose');
  await page.mouse.click(at.cx, at.cy);
  await page.keyboard.press('ArrowLeft');
  const moved = await settled(page, 'flower-red-rose');
  expect(moved.cx).toBeLessThan(at.cx);
  await page.keyboard.press('Control+z');
  expect((await settled(page, 'flower-red-rose')).cx).toBeCloseTo(at.cx, 0);
  await page.keyboard.press('Delete');
  await expect(page.getByTestId('flower-red-rose')).toHaveCount(0);
});
