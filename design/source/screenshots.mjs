// Saves a picture of every screen into design/images. Needs Playwright with Chromium.
import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('@playwright/test');
const design = new URL('../', import.meta.url);
const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
);
for (const file of readdirSync(new URL('screens/', design))) {
  if (!file.endsWith('.html')) continue;
  const page = await browser.newPage({ viewport: { width: 1280, height: 844 }, deviceScaleFactor: 2 });
  await page.goto(new URL(`screens/${file}`, design).href);
  await page.evaluate(() => document.fonts.ready);
  await page.locator('.bg').screenshot({
    path: fileURLToPath(new URL(`images/${file.replace('.html', '.jpg')}`, design)),
    type: 'jpeg',
    quality: 88,
  });
  await page.close();
}
await browser.close();
