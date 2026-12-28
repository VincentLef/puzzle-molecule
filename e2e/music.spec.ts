import { expect, test } from '@playwright/test';

test('music starts at the first tap, and mute is remembered', async ({ page }) => {
  const loaded: string[] = [];
  page.on('response', (response) => {
    if (response.url().endsWith('.mp3') && response.ok()) loaded.push(response.url());
  });
  const mute = page.getByRole('button', { name: 'Mute', exact: true });
  const unmute = page.getByRole('button', { name: 'Unmute' });
  await page.goto('/');
  await expect(mute).toBeVisible();
  expect(loaded).toHaveLength(0);
  await page.getByRole('link', { name: /^Reactions/ }).click();
  await expect.poll(() => loaded.length).toBe(1);

  await mute.click();
  await expect(unmute).toBeVisible();
  await page.reload();
  await expect(unmute).toBeVisible();
  await page.getByRole('link', { name: 'Menu' }).click();
  await expect(page.getByRole('heading', { name: 'Puzzle Molecule' })).toBeVisible();
  expect(loaded).toHaveLength(1);

  await unmute.click();
  await expect(mute).toBeVisible();
  await expect.poll(() => loaded.length).toBe(2);
});
