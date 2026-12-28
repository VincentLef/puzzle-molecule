import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

/** Bonds by tapping one atom, then the other. Dragging is covered in game.spec.ts. */
async function bond(page: Page, pairs: [number, number][]) {
  for (const atom of pairs.flat()) {
    await page.locator(`[data-atom="${atom}"]`).focus();
    await page.keyboard.press('Enter');
  }
}
async function cut(page: Page, bonds: string[]) {
  for (const name of bonds) {
    await page.locator(`[data-bond="${name}"]`).focus();
    await page.keyboard.press('Enter');
  }
}
const status = (page: Page) => page.getByRole('status');
const open = (page: Page, name: string | RegExp) => page.getByRole('navigation').getByRole('button', { name }).click();
const mode = (page: Page, name: string) =>
  page.getByRole('group', { name: 'Game mode' }).getByRole('button', { name }).click();

test('the map grows, and a tap on it goes back to a form', async ({ page, isMobile }) => {
  await open(page, 'C3H8O');
  const showMap = async () => {
    if (isMobile) await page.getByRole('button', { name: /^Map/ }).click();
  };
  await showMap();
  await expect(page.getByText('Find a first form to start the map.')).toBeVisible();
  if (isMobile) await page.getByRole('button', { name: 'Back to the board' }).click();

  // C, C, C, O
  await bond(page, [[0, 1], [1, 2], [2, 3]]);
  await expect(status(page)).toContainText('1-Propanol!');
  if (isMobile) await expect(page.getByRole('button', { name: 'Map (2 new)' })).toBeVisible();
  await showMap();
  await expect(page.getByText('2 new forms are one moved bond away.')).toBeVisible();
  await expect(page.getByRole('img', { name: 'A form you have not found' })).toHaveCount(2);
  if (isMobile) await page.getByRole('button', { name: 'Back to the board' }).click();

  await page.getByRole('button', { name: 'Clear board' }).click();
  await expect(page.locator('[data-bond]')).toHaveCount(0);
  await showMap();
  await page.getByRole('button', { name: '1-Propanol' }).click();
  await expect(page.locator('[data-bond]')).toHaveCount(3);
  await expect(status(page)).toContainText('printing inks');
});

test('vinyl alcohol turns into acetaldehyde by itself', async ({ page }) => {
  await open(page, 'C2H4O');
  // C, C, O
  await bond(page, [[0, 1], [0, 1], [1, 2]]);
  await expect(status(page)).toContainText('Vinyl alcohol!');
  await expect(status(page)).toContainText('turned into Acetaldehyde!', { timeout: 8000 });
  await expect(page.getByRole('button', { name: /^Double bond, Carbon 2 to Oxygen 3/ })).toHaveCount(1);
  await expect(page.getByText('2 of 3 found')).toBeVisible();
});

test('a change to the drawing stops vinyl alcohol from turning', async ({ page }) => {
  await open(page, 'C2H4O');
  await bond(page, [[0, 1], [0, 1], [1, 2]]);
  await expect(status(page)).toContainText('Vinyl alcohol!');
  await page.getByRole('button', { name: 'Undo' }).click();
  await page.waitForTimeout(4500);
  await expect(page.getByText('1 of 3 found')).toBeVisible();
});

test('a mystery is solved by trying forms and asking for clues', async ({ page }) => {
  await mode(page, 'Mystery');
  await open(page, 'C3H8O');
  const clues = page.getByRole('list', { name: 'Clues' }).getByRole('listitem');
  await expect(clues).toHaveCount(1);
  const more = page.getByRole('button', { name: 'Another clue' });
  while (await more.isVisible()) await more.click();
  await expect(page.getByText('1 of 3 fit')).toBeVisible();

  // C, C, C, O: 1-propanol, isopropyl alcohol, methoxyethane.
  for (const pairs of [[[0, 1], [1, 2], [2, 3]], [[0, 1], [1, 2], [1, 3]], [[0, 1], [1, 3], [3, 2]]] as [number, number][][]) {
    await page.getByRole('button', { name: 'Clear board' }).click({ force: true, timeout: 1000 }).catch(() => {});
    await bond(page, pairs);
    await expect(status(page)).toContainText(/Yes, I am|does not fit clue/);
    if ((await status(page).textContent())!.includes('Yes, I am')) break;
  }
  await expect(status(page)).toContainText('Yes, I am');
  await page.getByRole('button', { name: 'New mystery' }).click();
  await expect(clues).toHaveCount(1);
});

test('reactions count cuts and remember what is done', async ({ page }) => {
  await mode(page, 'Reactions');
  await open(page, 'Ethanol');
  // C, C, H×4, then O, H, H.
  await cut(page, ['0-1', '6-7']);
  await expect(status(page)).toContainText('2 bonds to make.');
  await bond(page, [[0, 6], [1, 7]]);
  await expect(status(page)).toContainText('Done with 2 cuts, the fewest possible!');
  await expect(status(page)).toContainText('ethene and hot steam');
  await page.getByRole('button', { name: 'Start again' }).click();
  await cut(page, ['0-2', '0-1', '6-7']);
  await bond(page, [[0, 6], [1, 7], [0, 2]]);
  await expect(status(page)).toContainText('Done with 3 cuts. It can be done with 2.');
  await page.reload();
  await mode(page, 'Reactions');
  await expect(page.getByRole('navigation')).toContainText('Ethanol ✓');
});
