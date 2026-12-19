import { unlockQuizzesForTest } from './story-progress-fixture';
import { expect, test } from '@playwright/test';

// 正式版不顯示缺圖代號，但可以用 data-art-id 稽核。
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
  await unlockQuizzesForTest(page, 'k1-01');
  test.skip(testInfo.project.name !== 'ipad', '只在 iPad 跑');
  await page.goto('./#/lesson/k1-01');
  await expect(page.locator('[data-testid="station"]').first()).toBeVisible();
  await page.goto('./#/lesson/k1-01/quiz/0');
  const pic = page.locator('[data-testid="quiz-pic"] [data-art-id^="k1-01/"]');
  await expect(pic).toBeVisible();
  await expect(pic).toHaveAttribute('data-art-id', /^k1-01\/[0-9a-z]{7}$/);
  const bodyText = await page.locator('body').innerText();
  expect(EMOJI.test(bodyText)).toBe(false);
});

test('首頁、〈拍拍手〉地圖和測驗載入對應裝置背景', async ({ page }, testInfo) => {
  await unlockQuizzesForTest(page, 'k1-01');
  const variant = testInfo.project.name === 'mobile' ? 'phone' : 'tablet';
  await page.goto('./#/');
  await expect(page.locator('[data-testid="screen-bg"]')).toHaveAttribute(
    'data-bg-id',
    `bg/home-${variant}`,
  );
  await expect.poll(() => page.locator('[data-testid="screen-bg"] img').evaluate((node) => node instanceof HTMLImageElement && node.naturalWidth > 0)).toBe(true);
  await page.goto('./#/lesson/k1-01');
  const mapBg = page.getByTestId('screen-bg');
  await expect(mapBg).toHaveAttribute('data-requested-bg-id', `bg/map-k1-01-${variant}`);
  // Hank #120：站點依 SVG 路線排，底圖不能再畫一條道路。
  await expect(mapBg).toHaveAttribute('data-bg-id', `bg/home-${variant}`);
  await expect(page.locator(`.dense-map-trail-${variant} .dense-map-trail-clay`)).toBeVisible();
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

test('正式版缺教材圖不發請求、不顯示代號，稽核仍能用 data-art-id 辨識', async ({ page }) => {
  await unlockQuizzesForTest(page, 'k1-01');
  const fakeArt = 'Browser test only placeholder without an asset';
  const id = 'k1-01/0nxygbj';
  let requests = 0;
  page.on('request', request => { if (request.url().endsWith('/art/' + id + '.webp')) requests += 1; });
  await page.route('**/content/k1-01.json', async route => {
    const response = await route.fetch();
    const lesson = await response.json();
    lesson.quizzes[0].items[0].art = fakeArt;
    await route.fulfill({ response, json: lesson });
  });
  await page.goto('./#/lesson/k1-01/quiz/0');
  const fallback = page.locator(`[data-art-id="${id}"]`);
  await expect(fallback).toHaveClass(/art-placeholder/);
  await expect(fallback).toHaveText('插圖準備中');
  expect(requests).toBe(0);
});

test('部署後圖檔取不到時，裝飾用代號不出現在畫面', async ({ page }) => {
  await unlockQuizzesForTest(page, 'k1-01');
  await page.route('**/art/ui/stage-skins/quiz-dot-todo.webp', route => route.fulfill({status:404}));
  await page.goto('./#/lesson/k1-01/quiz/0');
  const fallback = page.locator('.art-placeholder[data-art-id="ui/stage-skins/quiz-dot-todo"]').first();
  await expect(fallback).toHaveAttribute('aria-hidden','true');
  await expect(fallback).toHaveText('');
});
