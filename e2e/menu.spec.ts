import { expect, test } from '@playwright/test';

test('the menu leads to a mode, then a level, and back', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Puzzle Molecule' })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Find them all/ })).toContainText('0 of 50 forms found');
  await page.getByRole('link', { name: /^Find them all/ }).click();
  await expect(page.getByRole('link')).toHaveCount(17); // the tutorial, fifteen formulas and the way back
  await page.getByRole('link', { name: 'Menu' }).click();
  await page.getByRole('link', { name: /^Reactions/ }).click();
  await page.getByRole('link', { name: /^Ammonia/ }).click();
  await expect(page.getByRole('heading', { name: 'Ammonia' })).toBeVisible();
  await expect(page.getByText('Turn everything on the board into:')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Reactions' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Puzzle Molecule' })).toBeVisible();
});

test('a level is started fresh, and back after "Next level" leads to the list', async ({ page }) => {
  await page.goto('/#find');
  await page.getByRole('link', { name: 'H2O, 0 of 1 found' }).click();
  for (const atom of [0, 2, 1, 2]) {
    await page.locator(`[data-atom="${atom}"]`).focus();
    await page.keyboard.press('Enter');
  }
  await page.getByRole('button', { name: 'Next level' }).click();
  await expect(page.getByRole('heading', { name: 'Build CH4' })).toBeVisible();
  await page.goBack();
  await page.getByRole('link', { name: 'H2O, 1 of 1 found' }).click();
  await expect(page.locator('[data-atom]')).toHaveCount(3);
  await expect(page.locator('[data-bond]')).toHaveCount(0);
});

test('an unknown address falls back to a screen that exists', async ({ page }) => {
  await page.goto('/#find-gold');
  await expect(page.getByRole('heading', { name: 'Find them all' })).toBeVisible();
  await page.goto('/#nonsense');
  await expect(page.getByRole('heading', { name: 'Puzzle Molecule' })).toBeVisible();
});
