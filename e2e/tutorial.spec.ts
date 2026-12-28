import { expect, test, type Page } from '@playwright/test';

const status = (page: Page) => page.getByRole('status');
const entry = (page: Page) => page.getByRole('link', { name: /^Tutorial/ });

async function middle(page: Page, atom: number) {
  const disc = page.locator(`[data-atom="${atom}"] .disc`);
  await disc.click({ trial: true });
  const box = (await disc.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}
async function drag(page: Page, a: number, b: number) {
  const [from, to] = [await middle(page, a), await middle(page, b)];
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2);
  await page.mouse.move(to.x, to.y);
  await page.mouse.up();
}
/** Clicks where the bond is drawn, so this fails if the hand covers it. */
async function tapBond(page: Page, a: number, b: number) {
  const [p, q] = [await middle(page, a), await middle(page, b)];
  await page.mouse.click((p.x + q.x) / 2, (p.y + q.y) / 2);
}

test('the tutorial teaches the controls and the goal, then starts the first level', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /^Find them all/ }).click();
  // The first link after the way back.
  await expect(page.getByRole('link').nth(1)).toHaveAccessibleName('Tutorial, not done yet');
  await expect(entry(page)).toHaveClass('next');
  await entry(page).click();

  await expect(status(page)).toContainText('Drag an oxygen (O) next to the carbon (C)');
  await expect(page.locator('.hand.drag')).toBeVisible();
  const board = page.getByRole('group', { name: 'Board' });
  const height = (await board.boundingBox())!.height;
  await drag(page, 1, 0);
  await expect(status(page)).toContainText('Each dot is one more bond');
  await drag(page, 2, 0);
  await expect(status(page)).toContainText('Tap a line to make it a double bond');
  await tapBond(page, 0, 1);
  await expect(status(page)).toContainText('do the same with the other line');
  await tapBond(page, 0, 2);
  await expect(status(page)).toContainText('Carbon dioxide! No dots are left');
  await expect(status(page)).toContainText('fizzy drinks');
  await expect(page.locator('.hand')).toHaveCount(0);
  expect((await board.boundingBox())!.height).toBeCloseTo(height, 0);
  await page.getByRole('button', { name: 'Continue' }).click();

  // C, C, N
  await expect(status(page)).toContainText('hydrogens (H) join by themselves');
  await drag(page, 1, 0);
  await drag(page, 2, 0);
  await expect(status(page)).toContainText('Ethylamine! The same atoms can make one more molecule');
  await expect(page.getByText('1 of 2 found')).toBeVisible();
  for (let i = 0; i < 3; i++) await tapBond(page, 0, 1);
  await expect(status(page)).toContainText('bond the loose atom in a new place');
  await drag(page, 1, 2);
  await expect(status(page)).toContainText('Dimethylamine! You found every form');
  expect((await board.boundingBox())!.height).toBeCloseTo(height, 0);
  await page.getByRole('button', { name: 'Next level' }).click();
  await expect(page.getByRole('heading', { name: 'Build H2O' })).toBeVisible();

  await page.goBack();
  await page.reload();
  await expect(entry(page)).toHaveAccessibleName('Tutorial, done');
  await expect(page.getByRole('link', { name: /^H2O/ })).toHaveClass('next');
  // It can be played again from the start.
  await entry(page).click();
  await expect(page.getByText('0 of 1 found')).toBeVisible();
  await expect(status(page)).toContainText('Drag an oxygen');
});

test('the tutorial can be left for any level, and then stops asking for attention', async ({ page }) => {
  await page.goto('/#find-tutorial');
  await page.getByRole('link', { name: 'Find them all' }).click();
  await expect(entry(page)).toHaveClass('next');
  await page.getByRole('link', { name: /^H2O/ }).click();
  for (const atom of [0, 2, 1, 2]) {
    await page.locator(`[data-atom="${atom}"]`).focus();
    await page.keyboard.press('Enter');
  }
  await page.getByRole('link', { name: 'Find them all' }).click();
  await expect(entry(page)).not.toHaveClass('next');
  await expect(page.getByRole('link', { name: /^C2H6O,/ })).toHaveClass('next');
});

test('the tutorial helps after a wrong bond', async ({ page }) => {
  await page.goto('/#find-tutorial');
  await drag(page, 1, 0);
  await drag(page, 2, 1);
  await expect(status(page)).toContainText('The carbon needs both oxygens');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(status(page)).toContainText('Bond the other oxygen');
});
