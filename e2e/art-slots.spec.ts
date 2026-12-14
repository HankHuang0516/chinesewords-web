import { expect, test } from '@playwright/test';

// 美術插槽：圖未生出時顯示佔位框＋id，畫面不再出現 emoji。
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;

test('首頁〈拍拍手〉有已載入的美術封面，畫面無 emoji', async ({ page }) => {
  await page.goto('./#/');
  const card = page.locator('[data-testid="lesson-card"][data-lesson="k1-01"]');
  await expect(card).toBeVisible();
  const slot = card.locator('[data-art-id="k1-01/cover"]');
  await expect(slot).toBeVisible();
  await expect(slot).toHaveJSProperty('complete', true);
  await expect.poll(() => slot.evaluate((node) => node instanceof HTMLImageElement && node.naturalWidth > 0)).toBe(true);
  const bodyText = await page.locator('body').innerText();
  expect(EMOJI.test(bodyText)).toBe(false);
});

test('地圖與測驗圖是 Art 插槽，畫面無 emoji', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'ipad', '只在 iPad 跑');
  await page.goto('./#/lesson/k1-01');
  await expect(page.locator('[data-testid="station"]').first()).toBeVisible();
  await page.goto('./#/lesson/k1-01/quiz/0');
  const pic = page.locator('[data-testid="quiz-pic"] [data-art-id]');
  await expect(pic).toBeVisible();
  await expect(pic).toHaveAttribute('data-art-id', /^k1-01\/[0-9a-z]{7}$/);
  const bodyText = await page.locator('body').innerText();
  expect(EMOJI.test(bodyText)).toBe(false);
});

test('首頁、〈拍拍手〉地圖和測驗載入對應裝置背景', async ({ page }, testInfo) => {
  const variant = testInfo.project.name === 'mobile' ? 'phone' : 'tablet';
  await page.goto('./#/');
  await expect(page.locator('[data-testid="screen-bg"]')).toHaveAttribute(
    'data-bg-id',
    `bg/home-${variant}`,
  );
  await expect.poll(() => page.locator('[data-testid="screen-bg"] img').evaluate((node) => node instanceof HTMLImageElement && node.naturalWidth > 0)).toBe(true);
  await page.goto('./#/lesson/k1-01');
  await expect(page.locator('[data-testid="screen-bg"]')).toHaveAttribute(
    'data-bg-id',
    `bg/map-k1-01-${variant}`,
  );
  await expect.poll(() => page.locator('[data-testid="screen-bg"] img').evaluate((node) => node instanceof HTMLImageElement && node.naturalWidth > 0)).toBe(true);
  await page.goto('./#/lesson/k1-01/quiz/0');
  await expect(page.locator('[data-testid="screen-bg"]')).toHaveAttribute(
    'data-bg-id',
    `bg/quiz-${variant}`,
  );
  await expect.poll(() => page.locator('[data-testid="screen-bg"] img').evaluate((node) => node instanceof HTMLImageElement && node.naturalWidth > 0)).toBe(true);
  const bodyText = await page.locator('body').innerText();
  expect(EMOJI.test(bodyText)).toBe(false);
});
