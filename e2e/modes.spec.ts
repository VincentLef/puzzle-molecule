import { expect, test, type Page } from '@playwright/test';
import data from '../src/levels/levels.json' with { type: 'json' };
import type { Level } from '../src/levels/build.ts';

const levels = data as Level[];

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

test('a synthesis builds a compound step by step', async ({ page }) => {
  await page.goto('/#synthesis-vinegar');
  await expect(page.getByRole('heading', { name: 'Make Vinegar' })).toBeVisible();
  await expect(page.getByRole('img', { name: /^Energy/ })).toHaveCount(0);
  await expect(status(page)).toContainText('Tap a bond to cut it. Then drag');
  // Every step is in the panel, from the molecules it starts with to the compound.
  const route = page.getByRole('list', { name: 'Steps' });
  await expect(route).toContainText('Start with C2H4 + H2O');
  await expect(route).toContainText('Step 1. Turn the board into:');
  await expect(route).toContainText('Step 2. Acetaldehyde');
  await expect(route).toContainText('Step 3, with H2O2. Acetic acid');
  // Ethene and water: C, C, H×4, O, H, H.
  await cut(page, ['0-1', '6-7']);
  await bond(page, [[1, 6], [0, 7]]);
  await expect(status(page)).toContainText('Ethanol! Keep it for the next step.');

  await page.getByRole('button', { name: 'Next step' }).click();
  await expect(route).toContainText('Step 2. Turn the board into:');
  // Only the ethanol is left: C, C, O, H×6.
  await expect(page.locator('[data-atom]')).toHaveCount(9);
  await cut(page, ['0-3', '2-8']);
  await bond(page, [[0, 2], [3, 8]]);
  await expect(status(page)).toContainText('Acetaldehyde! Keep it for the next step.');

  await page.getByRole('button', { name: 'Next step' }).click();
  await expect(route).toContainText('Step 3, with H2O2. Turn the board into:');
  // The acetaldehyde, with hydrogen peroxide beside it.
  await expect(page.locator('[data-atom]')).toHaveCount(11);
  await cut(page, ['0-3', '7-8']);
  await bond(page, [[0, 7], [8, 3]]);
  await expect(status(page)).toContainText('Vinegar is finished!');
  await expect(status(page)).toContainText('vinegar');

  await page.goto('/#synthesis');
  await page.reload();
  await expect(page.getByRole('link', { name: /^Vinegar/ })).toContainText('Made ★');
});

test('a ring is drawn as a ring, and aspirin can be made on it', async ({ page }) => {
  await page.goto('/#synthesis-aspirin');
  // Phenol and carbon dioxide: the ring is C0 to C5, with the oxygen on C0.
  await expect(page.locator('[data-atom]')).toHaveCount(16);
  await cut(page, ['1-7', '13-14']);
  await bond(page, [[1, 13], [7, 14]]);
  await expect(status(page)).toContainText('Salicylic acid! Keep it for the next step.');

  await page.getByRole('button', { name: 'Next step' }).click();
  // The salicylic acid, with acetic acid beside it.
  await expect(page.locator('[data-atom]')).toHaveCount(24);
  await cut(page, ['9-15', '16-19']);
  await bond(page, [[9, 16], [15, 19]]);
  await expect(status(page)).toContainText('Aspirin is finished!');
  await expect(status(page)).toContainText('willow bark');
});

test('the steps are a carousel on a phone, and a column on a computer', async ({ page, isMobile }) => {
  await page.goto('/#synthesis-vinegar');
  const steps = page.getByRole('list', { name: 'Steps' }).locator('> li');
  const back = page.getByRole('button', { name: 'Previous step' });
  const on = page.getByRole('button', { name: 'Following step' });
  if (!isMobile) {
    await expect(on).toHaveCount(0);
    for (const step of await steps.all()) await expect(step).toBeInViewport();
    return;
  }
  // It opens on the step in hand, after the starting molecules.
  await expect(steps.nth(1)).toBeInViewport({ ratio: 0.9 });
  await expect(steps.nth(2)).not.toBeInViewport();
  await on.click();
  await expect(steps.nth(2)).toBeInViewport({ ratio: 0.9 });
  await on.click();
  await expect(on).toBeDisabled();
  for (let i = 2; i >= 0; i--) {
    await back.click();
    await expect(steps.nth(i)).toBeInViewport({ ratio: 0.9 });
  }
  await expect(back).toBeDisabled();

  // The next step brings its own item into view.
  await cut(page, ['0-1', '6-7']);
  await bond(page, [[1, 6], [0, 7]]);
  await page.getByRole('button', { name: 'Next step' }).click();
  await expect(steps.nth(2)).toBeInViewport({ ratio: 0.9 });

  // The board keeps more room than everything below it in the play area.
  const board = (await page.locator('.board').boundingBox())!;
  const panel = (await page.locator('aside').boundingBox())!;
  expect(board.height).toBeGreaterThan(2 * panel.height);
});

test('the goal of the step in hand opens as a large drawing', async ({ page }) => {
  await page.goto('/#synthesis-aspirin');
  const goal = page.locator('[aria-current="step"] .enlarge');
  const large = page.getByRole('dialog', { name: 'Enlarged molecule' });
  // Only the step in hand has one: the others are there to show the way.
  await expect(page.locator('.enlarge')).toHaveCount(1);
  const small = (await goal.locator('.thumb').boundingBox())!;
  await goal.click();
  await expect(large).toContainText('Salicylic acid, C7H6O3');
  expect((await large.locator('.thumb').boundingBox())!.height).toBeGreaterThan(3 * small.height);
  await large.getByRole('button', { name: 'Back to the board' }).click();
  await expect(large).toHaveCount(0);

  await goal.click();
  await page.keyboard.press('Escape');
  await expect(large).toHaveCount(0);
  // Beside the drawing, outside its frame.
  await goal.click();
  await page.mouse.click(5, 5);
  await expect(large).toHaveCount(0);
});

test('undo after moving an atom of a finished step keeps the step finished', async ({ page }) => {
  await page.goto('/#synthesis-vinegar');
  await cut(page, ['0-1', '6-7']);
  await bond(page, [[1, 6], [0, 7]]);
  await expect(page.getByRole('button', { name: 'Next step' })).toBeVisible();
  await page.waitForTimeout(400);
  const box = (await page.locator('[data-atom="0"] .disc').boundingBox())!;
  const board = (await page.locator('.board').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(board.x + 30, board.y + 30, { steps: 5 });
  await page.mouse.up();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(status(page)).toContainText('Ethanol! Keep it for the next step.');
  // The step before the last bond is not finished.
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: 'Next step' })).toHaveCount(0);
});

test('a synthesis goes on where it stopped', async ({ page }) => {
  await page.goto('/#synthesis-vinegar');
  await cut(page, ['0-1', '6-7']);
  await bond(page, [[1, 6], [0, 7]]);
  await page.getByRole('button', { name: 'Next step' }).click();
  await page.reload();
  await expect(page.getByRole('list', { name: 'Steps' })).toContainText('Step 2. Turn the board into:');
  await expect(page.locator('[data-atom]')).toHaveCount(9);
});

for (const [width, height] of [[360, 640], [412, 732], [844, 390], [915, 412]] as const) {
  test(`the goal is whole and the board has room at ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const [link, goal] of [['reactions-methane', 'aside > .goal'], ['synthesis-aspirin', '.now .goal']] as const) {
      await page.goto(`/#${link}`);
      await expect(page.locator(goal)).toBeInViewport({ ratio: 1 });
      const panel = (await page.locator('aside').boundingBox())!;
      const box = (await page.locator(goal).boundingBox())!;
      expect(box.y + box.height).toBeLessThanOrEqual(panel.y + panel.height + 1);
      expect((await page.locator('.board').boundingBox())!.height).toBeGreaterThan(240);
    }
  });
}

for (const [id, count, language] of [['c4h10o', 7, 'en'], ['c3h6o', 9, 'en'], ['c3h6o', 9, 'fr']] as const) {
  test(`the cards of the ${id} map stay clear of each other in ${language}`, async ({ page, isMobile }) => {
    const level = levels.find((item) => item.id === id)!;
    const state = { found: { [id]: level.forms.map(({ code }) => code) }, reacted: {}, made: {}, taught: true };
    await page.addInitScript(
      ([saved, speaks]) => {
        localStorage.setItem('puzzle-molecule', saved!);
        localStorage.setItem('puzzle-molecule-language', speaks!);
      },
      [JSON.stringify({ state, version: 1 }), JSON.stringify({ state: { language }, version: 1 })] as const,
    );
    await page.goto(`/#find-${id}`);
    if (isMobile) await page.getByRole('button', { name: language === 'fr' ? /^Carte/ : /^Map/ }).click();
    await expect(page.locator('.map button')).toHaveCount(count);
    const cards = await Promise.all((await page.locator('.map button').all()).map((card) => card.boundingBox()));
    cards.forEach((a, i) => {
      for (const b of cards.slice(i + 1)) {
        const wide = Math.min(a!.x + a!.width, b!.x + b!.width) - Math.max(a!.x, b!.x);
        const high = Math.min(a!.y + a!.height, b!.y + b!.height) - Math.max(a!.y, b!.y);
        expect(Math.min(wide, high)).toBeLessThanOrEqual(0);
      }
    });
  });
}
