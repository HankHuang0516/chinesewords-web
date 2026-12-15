import { expect, test } from '@playwright/test';
import { unlockQuizzesForTest } from './story-progress-fixture';

test('手機直達測驗，背景解碼前保留載入畫面', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await unlockQuizzesForTest(page, 'k1-01');
  let release!: () => void;
  const hold = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/art/bg/quiz-phone.webp', async route => { await hold; await route.continue(); });
  const seen = page.waitForRequest('**/art/bg/quiz-phone.webp');
  await page.goto('./#/lesson/k1-01/quiz/0', { waitUntil: 'domcontentloaded' });
  try {
    await seen;
    await expect(page.getByTestId('clay-loading')).toBeVisible();
    await expect(page.locator('.quiz-screen')).toHaveCount(0);
  } finally { release(); }
  await expect(page.locator('.quiz-screen')).toBeVisible();
  const background = page.locator('[data-bg-id="bg/quiz-phone"] img');
  await expect.poll(() => background.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
});
