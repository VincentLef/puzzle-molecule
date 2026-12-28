import { expect, test, type Page } from '@playwright/test';

async function bond(page: Page, atoms: number[]) {
  for (const atom of atoms) {
    await page.locator(`[data-atom="${atom}"]`).focus();
    await page.keyboard.press('Enter');
  }
}
const status = (page: Page) => page.getByRole('status');

test('the menu changes the language of the whole game, and it is kept', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Français' }).click();
  await expect(page.getByRole('heading', { name: 'Puzzle Molécule' })).toBeVisible();
  await expect(page).toHaveTitle('Puzzle Molécule');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await page.reload();
  await page.getByRole('link', { name: /^Trouvez tout/ }).click();
  await page.getByRole('link', { name: 'H2O, 0 trouvée sur 1' }).click();
  await expect(page.getByRole('button', { name: 'Oxygène 3, 2 liaisons libres' })).toBeVisible();
  await bond(page, [0, 2, 1, 2]);
  await expect(status(page)).toContainText('Eau ! Vous avez toutes les formes.');
  await expect(status(page)).toContainText('Tout être vivant');
  await expect(page.getByRole('button', { name: 'Niveau suivant' })).toBeVisible();

  await page.goto('/');
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('link', { name: /^Find them all/ })).toContainText('1 of 25 forms found');
});

test.describe('in a French browser', () => {
  test.use({ locale: 'fr-FR' });

  test('the game starts in French, in every mode', async ({ page }) => {
    await page.goto('/#find-tutorial');
    await expect(status(page)).toContainText('Faites glisser un oxygène (O)');
    await page.goto('/#reactions-methane');
    await expect(page.getByText('Transformez tout en')).toBeVisible();
    await page.goto('/#synthesis-vinegar');
    await expect(page.getByRole('heading', { name: 'Synthèse : vinaigre' })).toBeVisible();
    await expect(page.getByRole('list', { name: 'Étapes' })).toContainText('Étape 3, avec H2O2. Acide acétique');
  });
});
