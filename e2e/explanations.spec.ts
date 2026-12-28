import { expect, test, type Page } from '@playwright/test';

const dialog = (page: Page) => page.getByRole('dialog');

async function bond(page: Page, atoms: number[]) {
  for (const atom of atoms) {
    await page.locator(`[data-atom="${atom}"]`).focus();
    await page.keyboard.press('Enter');
  }
}

test('a formula in the list of reactions explains itself, and the rest of the row starts the level', async ({ page }) => {
  await page.goto('/#reactions');
  const row = page.getByRole('listitem').filter({ hasText: 'Hydrogen chloride' });
  await row.getByRole('button', { name: 'Cl2' }).click();
  await expect(dialog(page)).toContainText('Chlorine, Cl2');
  await expect(dialog(page)).toContainText('swimming pools');
  await dialog(page).getByRole('button', { name: 'Close' }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page).toHaveURL(/#reactions$/);

  // On the plus sign between two formulas.
  const [a, b] = [(await row.getByRole('button').nth(0).boundingBox())!, (await row.getByRole('button').nth(1).boundingBox())!];
  await page.mouse.click((a.x + a.width + b.x) / 2, a.y + a.height / 2);
  await expect(page).toHaveURL(/#reactions-hcl$/);
});

test('a level of the list is started by its formula, and explained by its mark', async ({ page }) => {
  await page.goto('/#find');
  await page.getByRole('button', { name: 'What is H2O?' }).click();
  await expect(dialog(page)).toContainText('Water, H2O');
  // The drawing is the answer of the level.
  await expect(dialog(page).locator('.thumb')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await page.getByRole('link', { name: /^H2O,/ }).click();
  await expect(page.getByRole('heading', { name: 'Build H2O' })).toBeVisible();
});

test('the formula of a level names only the forms that were found', async ({ page }) => {
  await page.goto('/#find-c2h6o');
  const formula = page.getByRole('heading').getByRole('button', { name: 'C2H6O' });
  await formula.click();
  await expect(dialog(page)).toContainText('connect in 2 ways');
  await expect(dialog(page)).toContainText('2 not found yet');
  await expect(dialog(page)).not.toContainText(/ethanol|ether/i);
  await page.keyboard.press('Escape');

  // Ethanol. The atoms are C, C, H×6, O.
  await bond(page, [0, 1, 1, 8, 8, 2, 0, 3, 0, 4, 0, 5, 1, 6, 1, 7]);
  await expect(page.getByRole('status')).toContainText('Ethanol!');
  await formula.click();
  await expect(dialog(page)).toContainText('beer and wine');
  await expect(dialog(page)).toContainText('1 not found yet');
  await expect(dialog(page)).not.toContainText(/ether/i);
});

test('every goal opens as a large drawing with its explanation', async ({ page }) => {
  await page.goto('/#synthesis-aspirin');
  const goal = page.locator('[aria-current="step"] .enlarge');
  const small = (await goal.locator('.thumb').boundingBox())!;
  await goal.click();
  await expect(dialog(page)).toContainText('Salicylic acid, C7H6O3');
  await expect(dialog(page)).toContainText('acne');
  expect((await dialog(page).locator('.thumb').boundingBox())!.height).toBeGreaterThan(3 * small.height);
  // On the explanation it stays, beside it it closes.
  await dialog(page).getByText('acne').click();
  await expect(dialog(page)).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(dialog(page)).toHaveCount(0);

  await page.goto('/#reactions-methane');
  await page.getByRole('list', { name: 'Goal' }).getByRole('button', { name: 'H2O' }).click();
  await expect(dialog(page)).toContainText('Water, H2O');
});

test('going back closes the explanation', async ({ page }) => {
  await page.goto('/#reactions');
  await page.getByRole('link', { name: /^Ammonia/ }).click();
  await page.getByRole('list', { name: 'Goal' }).getByRole('button', { name: /NH3/ }).click();
  await expect(dialog(page)).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Reactions' })).toBeVisible();
  await expect(dialog(page)).toHaveCount(0);
});

test('the explanation is in the language of the game, and fits a small phone', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('puzzle-molecule-language', JSON.stringify({ state: { language: 'fr' }, version: 1 })),
  );
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/#synthesis-aspirin');
  await page.locator('[aria-current="step"] .enlarge').click();
  await expect(dialog(page)).toContainText('l’acné et les verrues');
  await expect(dialog(page).getByRole('button', { name: 'Fermer' })).toBeInViewport({ ratio: 1 });
});
