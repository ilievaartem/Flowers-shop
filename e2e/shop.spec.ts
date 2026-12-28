import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const fillDelivery = async (page: Page) => {
  const values = {
    Recipient: 'Ada Moss',
    'Street and house number': '5 Elm Street',
    City: 'Portland',
    Postcode: '97201',
    'Your name': 'Sam Reed',
    Email: 'sam@example.com',
    Phone: '+1 555 123 4567',
  };
  for (const [name, value] of Object.entries(values)) {
    await page.getByRole('textbox', { name }).fill(value);
  }
};

test('home leads to the shop', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('stem by stem');
  await page.getByRole('link', { name: 'Shop bouquets' }).click();
  await expect(page).toHaveURL(/\/shop/);
});

test('search and category live in the URL and survive a reload', async ({ page }) => {
  await page.goto('/shop');
  await page.getByPlaceholder(/Peony/).fill('peony');
  await expect(page).toHaveURL(/q=peony/);
  await page.getByRole('radio', { name: 'Bouquets', exact: true }).click();
  await expect(page).toHaveURL(/category=bouquets/);
  const results = page.getByText(/^\d+ results?$/);
  const before = await results.textContent();
  expect(before).not.toBe('24 results');
  await page.reload();
  await expect(results).toHaveText(before!);
  await expect(page.getByPlaceholder(/Peony/)).toHaveValue('peony');
});

test('a search with no match offers a way back', async ({ page }) => {
  await page.goto('/shop?q=cactus+wreath');
  await expect(page.getByRole('link', { name: /Orchard Row/ })).toHaveCount(0);
  await page
    .getByRole('button', { name: /clear|show/i })
    .first()
    .click();
  await expect(page.getByText('24 results')).toBeVisible();
});

test('buys flowers as a guest', async ({ page }) => {
  await page.goto('/flowers/orchard-row');
  await page.getByRole('radio', { name: /Generous/ }).click();
  await page
    .getByRole('button', { name: 'One more' })
    .or(page.getByLabel(/^One more/))
    .first()
    .click();
  await page.getByRole('button', { name: /Add to bag/ }).click();
  await page.goto('/bag');
  await expect(page.getByText('$188.00').first()).toBeVisible();
  await page.getByRole('link', { name: 'Check out' }).click();

  // An empty form explains itself and does not place an order.
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByText('Enter who the flowers are for')).toBeVisible();
  await expect(page).toHaveURL(/checkout/);

  await fillDelivery(page);
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByRole('heading', { name: 'Thank you. We have your order.' })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Orchard Row', { exact: true })).toBeVisible();
  await page.goto('/orders');
  await expect(page.getByText(/\$188\.00/)).toBeVisible();
  await page.goto('/bag');
  await expect(page.getByText('$188.00')).toHaveCount(0);
});

test('removing a line can be undone', async ({ page }) => {
  await page.goto('/flowers/ember');
  await page.getByRole('button', { name: /Add to bag/ }).click();
  await page.getByRole('button', { name: 'View bag' }).click();
  await expect(page).toHaveURL(/\/bag/);
  // The product page stays loaded behind the bag, so look at visible text only.
  const line = page.getByText('Ember', { exact: true }).filter({ visible: true });
  await expect(line).toBeVisible();
  await page
    .getByRole('button', { name: /^Remove/ })
    .last()
    .click();
  await expect(line).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(line).toBeVisible();
});

test('favorites are kept', async ({ page }) => {
  await page.goto('/flowers/ember');
  await page
    .getByRole('button', { name: /favorite/i })
    .first()
    .click();
  await page.goto('/favorites');
  await expect(page.getByRole('link', { name: /Ember/ }).first()).toBeVisible();
});

test('creates an account, signs out and back in', async ({ page, problems }) => {
  await page.goto('/sign-in');
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByRole('textbox', { name: 'Name' }).fill('Ada Moss');
  await page.getByRole('textbox', { name: 'Email' }).fill('ada@example.com');
  await page.getByRole('textbox', { name: 'Password' }).fill('sweet-peas');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/account/);
  await page.goto('/account');
  await expect(page.getByRole('textbox', { name: /name/i }).first()).toHaveValue('Ada Moss');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/sign-in');
  await page.getByRole('textbox', { name: 'Email' }).fill('ada@example.com');
  await page.getByRole('textbox', { name: 'Password' }).fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('That email and password do not match.')).toBeVisible();
  // Against Supabase the browser itself logs the refused sign-in. Nothing else may be logged.
  const refused = problems.findIndex((p) => p.includes('status of 400'));
  if (refused >= 0) problems.splice(refused, 1);
  await page.getByRole('textbox', { name: 'Password' }).fill('sweet-peas');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/account/);
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
});

test('pages fit the screen and have one main heading', async ({ page }) => {
  for (const path of [
    '/',
    '/shop',
    '/flowers/ember',
    '/builder',
    '/bag',
    '/checkout',
    '/sign-in',
    '/account',
    '/credits',
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 }), path).toHaveCount(1);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});
