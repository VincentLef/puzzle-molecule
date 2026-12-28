import { expect, test, type Page } from '@playwright/test';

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
test('the map grows, and a tap on it goes back to a form', async ({ page, isMobile }) => {
  await page.goto('/#find-c3h8o');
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
  await page.goto('/#find-c2h4o');
  // C, C, O
  await bond(page, [[0, 1], [0, 1], [1, 2]]);
  await expect(status(page)).toContainText('Vinyl alcohol!');
  await expect(status(page)).toContainText('turned into Acetaldehyde!', { timeout: 8000 });
  await expect(page.getByRole('button', { name: /^Double bond, Carbon 2 to Oxygen 3/ })).toHaveCount(1);
  await expect(page.getByText('2 of 3 found')).toBeVisible();
});

test('a change to the drawing stops vinyl alcohol from turning', async ({ page }) => {
  await page.goto('/#find-c2h4o');
  await bond(page, [[0, 1], [0, 1], [1, 2]]);
  await expect(status(page)).toContainText('Vinyl alcohol!');
  await page.getByRole('button', { name: 'Undo' }).click();
  await page.waitForTimeout(4500);
  await expect(page.getByText('1 of 3 found')).toBeVisible();
});

test('reactions count energy and remember what is done', async ({ page }) => {
  await page.goto('/#reactions-ethanol');
  // C, C, H×4, then O, H, H.
  await cut(page, ['0-1', '6-7']);
  await expect(status(page)).toContainText('2 bonds to make.');
  await bond(page, [[0, 6], [1, 7]]);
  await expect(status(page)).toContainText('Done with 2 energy, the least possible!');
  await expect(status(page)).toContainText('ethene and hot steam');
  await page.getByRole('button', { name: 'Start again' }).click();
  await cut(page, ['0-2', '0-1', '6-7']);
  await bond(page, [[0, 6], [1, 7], [0, 2]]);
  await expect(status(page)).toContainText('Done with 3 energy. Do it with 2 to earn a star.');
  await page.goto('/#reactions');
  await page.reload();
  await expect(page.getByRole('link', { name: /^Ethanol/ })).toContainText('Done with 2 energy ★');
});

test('a reaction fails without energy, and starts over', async ({ page }) => {
  await page.goto('/#reactions-hcl');
  await expect(page.getByRole('img', { name: 'Energy: 4 of 4 left' })).toBeVisible();
  // H, H, Cl, Cl
  for (let i = 0; i < 3; i++) {
    await cut(page, ['0-1']);
    await bond(page, [[0, 1]]);
  }
  await cut(page, ['0-1']);
  await expect(status(page)).toContainText('Out of energy!');
  await expect(page.getByRole('img', { name: 'Energy: 0 of 4 left' })).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('img', { name: 'Energy: 4 of 4 left' })).toBeVisible();
  await expect(page.locator('[data-bond]')).toHaveCount(2);
  await expect(status(page)).toContainText('Tap a bond to cut it');
});
