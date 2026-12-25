import { expect, test } from '@playwright/test';
import { go, guard, open, press, step } from './kit';
/* eslint-disable @typescript-eslint/no-explicit-any */
const same = { maxDiffPixelRatio: 0.03, threshold: 0.25 };
test('P8 three skies and eight desserts look as they did', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 444 }); const bad = guard(page); await open(page, { taught: true, name: '画', raced: true }); await page.evaluate(() => { (window as any).__t.seed(7); Math.random = () => 0.5; }); await press(page, '#start'); await press(page, '.menu .jelly');
  for (let c = 0; c < 8; c++) { await press(page, `[data-ch="${c}"]`); await page.evaluate(() => { (window as any).__g.stage.time = 4; }); await step(page, 20, true); await expect(page.locator('#view')).toHaveScreenshot(`dessert-${c}.png`, same); }
  await press(page, '[data-ch="0"]'); await go(page); await step(page, 20); await page.evaluate(() => (window as any).__t.auto()); await step(page, 420);
  for (const [m, n] of [[0, 'peach'], [1, 'berry'], [2, 'grape']] as const) { await page.evaluate((m) => (window as any).__t.mood(m), m); await step(page, 1, true); await expect(page.locator('#view')).toHaveScreenshot(`sky-${n}.png`, same); } expect(bad).toEqual([]);
});
for (const [k, name] of [[1, 'chocolate'], [2, 'snow']] as const) test(`P8 the ${name} course looks as it did, day, dusk and night`, async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 444 }); const bad = guard(page); await open(page, { taught: true, name: '画', raced: true }); await page.evaluate(() => { (window as any).__t.seed(7); Math.random = () => 0.5; }); await press(page, '#start'); await press(page, '.menu .jelly'); await press(page, '[data-ch="0"]'); await go(page, k); await step(page, 20); await page.evaluate(() => (window as any).__t.auto()); await step(page, 420);
  for (const m of [0, 1, 2]) { await page.evaluate((m) => (window as any).__t.mood(m), m); await step(page, 1, true); await expect(page.locator('#view')).toHaveScreenshot(`${name}-${m}.png`, same); } expect(bad).toEqual([]);
});
