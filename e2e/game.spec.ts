import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/#find-h2o');
});

/** Waits for atoms to stop gliding, then gives the centre of one on screen. */
async function centre(page: Page, atom: number) {
  const disc = page.locator(`[data-atom="${atom}"] .disc`);
  await disc.click({ trial: true });
  const box = (await disc.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Drags with a real finger on the phone project and with the mouse on desktop. */
async function drag(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
  touch: boolean,
  onMove?: (at: { x: number; y: number }) => Promise<void>,
) {
  const path = [0.3, 0.7, 1].map((t) => ({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t }));
  if (touch) {
    const client = await page.context().newCDPSession(page);
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: { x: number; y: number }[]) =>
      client.send('Input.dispatchTouchEvent', { type, touchPoints });
    await send('touchStart', [from]);
    for (const point of path) {
      await send('touchMove', [point]);
      await onMove?.(point);
    }
    await send('touchEnd', []);
    await client.detach();
  } else {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (const point of path) {
      await page.mouse.move(point.x, point.y);
      await onMove?.(point);
    }
    await page.mouse.up();
  }
}

async function bondAll(page: Page, pairs: [number, number][], touch: boolean) {
  for (const [a, b] of pairs) await drag(page, await centre(page, a), await centre(page, b), touch);
}

const status = (page: Page) => page.getByRole('status');

test('plays every level to the end and keeps progress', async ({ page, hasTouch }) => {
  // H2O: atoms are H, H, O.
  await bondAll(page, [[0, 2], [1, 2]], hasTouch);
  await expect(status(page)).toContainText('Water! That is every form.');
  await expect(status(page)).toContainText('Every living thing needs it.');
  await page.getByRole('button', { name: 'Next level' }).click();

  // CH4: atoms are C, H×4.
  await bondAll(page, [[0, 1], [0, 2], [0, 3], [0, 4]], hasTouch);
  await expect(status(page)).toContainText('Methane! That is every form.');
  await page.getByRole('button', { name: 'Next level' }).click();

  // CH4O: atoms are C, H×4, O.
  await bondAll(page, [[0, 1], [0, 2], [0, 3], [0, 5], [5, 4]], hasTouch);
  await expect(status(page)).toContainText('Methanol! That is every form.');
  await page.getByRole('button', { name: 'Next level' }).click();

  // C2H6O: atoms are C, C, H×6, O.
  await bondAll(page, [[0, 1], [1, 8], [8, 2], [0, 3], [0, 4], [0, 5], [1, 6], [1, 7]], hasTouch);
  await expect(status(page)).toContainText('Ethanol!');
  await page.getByRole('button', { name: 'Clear board' }).click();
  // The same molecule built from the other carbon is not a new form.
  await bondAll(page, [[1, 0], [0, 8], [8, 7], [1, 2], [1, 3], [1, 4], [0, 5], [0, 6]], hasTouch);
  await expect(status(page)).toContainText('already found Ethanol');
  await page.getByRole('button', { name: 'Clear board' }).click();
  await bondAll(page, [[0, 8], [1, 8], [0, 2], [0, 3], [0, 4], [1, 5], [1, 6], [1, 7]], hasTouch);
  await expect(status(page)).toContainText('Dimethyl ether! That is every form.');
  await page.getByRole('button', { name: 'Next level' }).click();

  // C4H10: carbons only.
  await bondAll(page, [[0, 1], [1, 2], [2, 3]], hasTouch);
  await expect(status(page)).toContainText('Butane!');
  await page.getByRole('button', { name: 'Clear board' }).click();
  await bondAll(page, [[0, 1], [0, 2], [0, 3]], hasTouch);
  await expect(status(page)).toContainText('Isobutane! That is every form.');
  await page.getByRole('button', { name: 'Next level' }).click();

  // C3H6: a double bond first, then a ring reached by changing the same drawing.
  await bondAll(page, [[0, 1], [1, 2]], hasTouch);
  await expect(status(page)).toContainText('room for 8 hydrogens, but you have 6');
  await bondAll(page, [[0, 1]], hasTouch);
  await expect(status(page)).toContainText('Propene!');
  await page.getByRole('button', { name: 'Undo' }).click();
  await bondAll(page, [[0, 2]], hasTouch);
  await expect(status(page)).toContainText('Cyclopropane! That is every form.');

  await page.goto('/#find');
  await page.reload();
  for (const score of ['H2O, 1 of 1', 'CH4, 1 of 1', 'CH4O, 1 of 1', 'C2H6O, 2 of 2', 'C4H10, 2 of 2', 'C3H6, 2 of 2']) {
    await expect(page.getByRole('link', { name: `${score} found` })).toBeVisible();
  }
});

test('refuses a bond over the valence', async ({ page, hasTouch }) => {
  await bondAll(page, [[0, 1], [0, 2]], hasTouch);
  await expect(status(page)).toContainText('No open bond left there');
  await expect(page.locator('[data-bond]')).toHaveCount(1);
});

test('explains a found form without resizing the board', async ({ page }) => {
  const board = page.getByRole('group', { name: 'Board' });
  for (const [level, bonds, text] of [
    ['c4h10', [[0, 1], [0, 2], [0, 3]], 'cooling gas inside many fridges'],
    ['c3h6', [[0, 1], [1, 2], [0, 2]], 'put patients to sleep'],
  ] as const) {
    await page.goto(`/#find-${level}`);
    const before = await board.boundingBox();
    for (const atom of bonds.flat()) {
      await page.locator(`[data-atom="${atom}"]`).focus();
      await page.keyboard.press('Enter');
    }
    await expect(status(page)).toContainText(text);
    expect((await board.boundingBox())!.height).toBeCloseTo(before!.height, 0);
    // The explanation belongs to the discovery, so it goes once the drawing changes.
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(status(page)).not.toContainText(text);
  }
});

test('a tap on a found name shows its explanation again', async ({ page, hasTouch }) => {
  await bondAll(page, [[0, 2], [1, 2]], hasTouch);
  await page.reload();
  const text = 'Every living thing needs it.';
  await expect(status(page)).not.toContainText(text);
  const board = page.getByRole('group', { name: 'Board' });
  const before = (await board.boundingBox())!;
  const name = page.getByRole('button', { name: 'Water' });
  await (hasTouch ? name.tap() : name.click());
  await expect(status(page)).toContainText(text);
  await expect(page.locator('[data-bond]')).toHaveCount(0);
  expect((await board.boundingBox())!.height).toBeCloseTo(before.height, 0);
  await bondAll(page, [[0, 2]], hasTouch);
  await expect(status(page)).not.toContainText(text);
});

test('taps bond atoms, change a bond, and undo', async ({ page }) => {
  await page.goto('/#find-c4h10');
  await page.locator('[data-atom="0"] .disc').click();
  await page.locator('[data-atom="1"] .disc').click();
  const bond = page.locator('[data-bond]');
  await expect(bond).toHaveAccessibleName(/^Single bond/);
  // Tapped at its middle, like a finger would.
  const tap = async () => {
    const a = await centre(page, 0);
    const b = await centre(page, 1);
    await page.mouse.click((a.x + b.x) / 2, (a.y + b.y) / 2);
  };
  await tap();
  await expect(bond).toHaveAccessibleName(/^Double bond/);
  await tap();
  await expect(bond).toHaveAccessibleName(/^Triple bond/);
  await tap();
  await expect(bond).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(bond).toHaveAccessibleName(/^Triple bond/);
});

test('works from the keyboard', async ({ page }) => {
  for (const atom of [0, 2, 1, 2]) {
    await page.locator(`[data-atom="${atom}"]`).focus();
    await page.keyboard.press('Enter');
  }
  await expect(status(page)).toContainText('Water!');
});

test('a drop on empty space moves the atom', async ({ page, hasTouch }) => {
  const board = (await page.getByRole('group', { name: 'Board' }).boundingBox())!;
  const before = await centre(page, 0);
  const corner = { x: board.x + board.width * 0.8, y: board.y + board.height * 0.88 };
  await drag(page, before, corner, hasTouch);
  const after = await centre(page, 0);
  expect(Math.hypot(after.x - corner.x, after.y - corner.y)).toBeLessThan(4);
  await expect(page.locator('[data-bond]')).toHaveCount(0);
});

test('the held atom stays under the pointer and pulls its molecule along', async ({ page, hasTouch }) => {
  await bondAll(page, [[0, 2]], hasTouch);
  const board = (await page.getByRole('group', { name: 'Board' }).boundingBox())!;
  const middle = await centre(page, 0);
  // Grabbed off centre: the atom must keep that offset instead of jumping to the pointer.
  const grab = { x: middle.x + 6, y: middle.y + 4 };
  const partnerBefore = await centre(page, 2);
  // Near the bottom edge, so the pull is long enough on any board height.
  const end = { x: board.x + board.width * 0.3, y: board.y + board.height - 58 };
  const now = async (atom: number) => {
    const box = (await page.locator(`[data-atom="${atom}"] .disc`).boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  await drag(page, grab, end, hasTouch, async (at) => {
    // Polled, because the browser holds touch moves until its next frame.
    const gap = async () => {
      const atom = await now(0);
      return Math.hypot(atom.x + 6 - at.x, atom.y + 4 - at.y);
    };
    await expect.poll(gap, { intervals: [16], timeout: 1000 }).toBeLessThan(2);
  });
  const partnerAfter = await now(2);
  expect(Math.hypot(partnerAfter.x - partnerBefore.x, partnerAfter.y - partnerBefore.y)).toBeGreaterThan(20);
  await expect(page.locator('[data-bond]')).toHaveCount(1);
});

test('a drop near an atom bonds it, without touching', async ({ page, hasTouch }) => {
  const oxygen = await centre(page, 2);
  const hydrogen = await centre(page, 0);
  const disc = (await page.locator('[data-atom="2"] .disc').boundingBox())!;
  // Discs have a radius of 25 units, so this stops 90 units from the oxygen.
  const away = (90 / 50) * disc.width;
  const distance = Math.hypot(hydrogen.x - oxygen.x, hydrogen.y - oxygen.y);
  const stop = {
    x: oxygen.x + ((hydrogen.x - oxygen.x) * away) / distance,
    y: oxygen.y + ((hydrogen.y - oxygen.y) * away) / distance,
  };
  await drag(page, hydrogen, stop, hasTouch);
  await expect(page.locator('[data-bond="0-2"]')).toHaveCount(1);
});

test('undo after moving an atom of a finished form still says what it is', async ({ page }) => {
  await page.goto('/#find-c4h10');
  for (const atom of [0, 1, 1, 2, 2, 3]) {
    await page.locator(`[data-atom="${atom}"]`).focus();
    await page.keyboard.press('Enter');
  }
  await expect(page.getByRole('status')).toContainText('Butane!');
  await page.waitForTimeout(400);
  const box = (await page.locator('[data-atom="0"] .disc').boundingBox())!;
  const board = (await page.locator('.board').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(board.x + 30, board.y + 30, { steps: 5 });
  await page.mouse.up();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('status')).toContainText('pocket lighters');
});

test('a drop beside a new atom closes a ring, even past a bonded neighbour', async ({ page }) => {
  await page.goto('/#find-c3h6');
  for (const atom of [0, 1, 0, 2]) {
    await page.locator(`[data-atom="${atom}"]`).focus();
    await page.keyboard.press('Enter');
  }
  await page.waitForTimeout(400);
  const middle = async (atom: number) => {
    const { x, y, width, height } = (await page.locator(`[data-atom="${atom}"] .disc`).boundingBox())!;
    return { x: x + width / 2, y: y + height / 2, unit: width / 50 };
  };
  const [from, to] = [await middle(1), await middle(2)];
  const gap = (55 * from.unit) / Math.hypot(from.x - to.x, from.y - to.y);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x + (from.x - to.x) * gap, to.y + (from.y - to.y) * gap, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByRole('status')).toContainText('Cyclopropane!');
});

test('a tap on a bond right beside an atom is a tap on the bond', async ({ page }) => {
  await page.goto('/#find-c4h10');
  for (const atom of [0, 1]) {
    await page.locator(`[data-atom="${atom}"]`).focus();
    await page.keyboard.press('Enter');
  }
  await page.waitForTimeout(400);
  const boxes = await Promise.all([0, 1].map((atom) => page.locator(`[data-atom="${atom}"] .disc`).boundingBox()));
  const [p, q] = boxes.map((box) => ({ x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 })) as [
    { x: number; y: number },
    { x: number; y: number },
  ];
  // Just outside the circle of the first atom, and well inside its touch area.
  const near = (30 * boxes[0]!.width) / 50 / Math.hypot(q.x - p.x, q.y - p.y);
  await page.mouse.click(p.x + (q.x - p.x) * near, p.y + (q.y - p.y) * near);
  await expect(page.getByRole('button', { name: /^Double bond/ })).toHaveCount(1);
});

test('a tap on a bond right after a quick drag counts', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Only touch browsers drop the click.');
  await page.goto('/#reactions-ethanol');
  await expect(page.locator('[data-bond="0-1"]')).toHaveCount(1);
  await page.waitForTimeout(400);
  const middle = async (atom: number) => {
    const { x, y, width, height } = (await page.locator(`[data-atom="${atom}"] .disc`).boundingBox())!;
    return { x: x + width / 2, y: y + height / 2 };
  };
  const from = await middle(6);
  const touch = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: { x: number; y: number }[]) =>
    touch.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  await send('touchStart', [from]);
  for (let i = 1; i <= 6; i++) await send('touchMove', [{ x: from.x, y: from.y - 12 * i }]);
  await send('touchEnd', []);
  await page.waitForTimeout(100);
  const [p, q] = [await middle(0), await middle(1)];
  await page.touchscreen.tap((p.x + q.x) / 2, (p.y + q.y) / 2);
  await expect(page.getByRole('button', { name: /^Single bond, Carbon 1 to Carbon 2/ })).toHaveCount(1);
});
