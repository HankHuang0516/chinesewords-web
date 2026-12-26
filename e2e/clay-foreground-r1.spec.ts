import { expect, test } from '@playwright/test';
import type { LessonIndex } from '../src/data/types';

test('未開放的年級進入黏土鎖定畫面，返回仍是首頁', async ({ page }) => {
  await page.route('**/content/index.json', async route => {
    const response = await route.fetch();
    const index = await response.json() as LessonIndex;
    const grades = index.grades.map(grade =>
      grade.grade === 2 || grade.grade === 3 ? { ...grade, open: false } : grade);
    await route.fulfill({ response, json: { ...index, grades } });
  });
  await page.goto('./#/');
  await page.getByTestId('grade-card').filter({ hasText: '二年級' }).click();
  await expect(page).toHaveURL(/#\/grade\/2$/);
  await expect(page.getByTestId('locked-grade').getByRole('heading')).toHaveText('二年級即將推出');
  await expect(page.getByTestId('locked-grade').locator('img[data-art-id="ui/lock"]')).toBeVisible();
  await page.getByRole('button', { name: '三年級', exact: true }).click();
  await expect(page.getByRole('heading', { name: '三年級即將推出' })).toBeVisible();
  await page.getByRole('button', { name: '返回', exact: true }).click();
  await expect(page).toHaveURL(/#\/$/);
  await page.getByTestId('grade-card').filter({ hasText: '二年級' }).click();
  await page.goBack();
  await expect(page.getByRole('heading', { name: '國小認字寫字' })).toBeVisible();
});

test('載入有小芽、進度點和可返回的圓鈕', async ({ page }) => {
  await page.addInitScript(() => {
    const fetchReal = window.fetch.bind(window);
    const resume = new Promise<void>(done => window.addEventListener('r1-release-index', () => done(), { once: true }));
    window.fetch = async (input, init) => {
      if (String(input).endsWith('/content/index.json')) await resume;
      return fetchReal(input, init);
    };
  });
  await page.goto('./?r1=hold-index#/', { waitUntil: 'domcontentloaded' });
  try {
    const screen = page.getByTestId('clay-loading');
    await expect(screen.getByRole('status')).toContainText('載入中');
    await expect(screen.locator('img.r1-load-mascot')).toBeVisible();
    await expect(screen.locator('.r1-load-ring > span')).toHaveCount(8);
    await expect(screen.locator('.r1-load-progress img')).toHaveCount(5);
    await expect(screen.getByTestId('btn-loading-home')).toHaveAccessibleName('返回');
  } finally { await page.evaluate(() => window.dispatchEvent(new Event('r1-release-index'))); }
  await expect(page.getByRole('heading', { name: '國小認字寫字' })).toBeVisible();
});

test('家長頁保留紀錄與備份，逐字紀錄改用卡片', async ({ page }) => {
  await page.goto('./#/parent');
  await expect(page.getByTestId('parent-total-time')).toContainText('總學習時間');
  await expect(page.getByRole('button', { name: '匯出進度' })).toBeVisible();
  await expect(page.getByText('匯入進度', { exact: true })).toBeVisible();
  await expect(page.getByTestId('parent-group-toggle').first()).toBeVisible();
  for (const g of await page.getByTestId('parent-group-toggle').all()) await g.click();
  await page.getByTestId('parent-lesson-toggle').first().click();
  const card = page.locator('.r1-practice-card').first();
  for (const name of ['描寫次數', '錯幾筆', '最後練習']) await expect(card.getByText(name)).toBeVisible();
  await expect(page.locator('.r1-parent-scene img.r1-parent-dad')).toBeVisible();
});

test('關於頁資料來源與說明圓鈕可定位，原連結仍長按', async ({ page }) => {
  await page.goto('./#/about');
  await page.getByRole('button', { name: '使用說明' }).click();
  await expect(page.getByText('例句、測驗和故事是另外寫的', { exact: false })).toBeFocused();
  await page.getByRole('button', { name: '資料來源', exact: true }).click();
  await expect(page.getByRole('heading', { name: /資料來源連結/ })).toBeFocused();
  await expect(page.getByTestId('about-link').first()).toHaveAccessibleName(/長按 2 秒/);
});

test('拼句保留播放與作答流程，前景、字卡與下一步在畫面內', async ({ page }) => {
  await page.goto('./#/lesson/k1-01/char/%E6%8B%8D/sentence');
  await expect(page.getByTestId('btn-prompt-replay')).toBeVisible();
  await page.getByTestId('btn-scatter').click();
  const next = page.getByTestId('btn-next');
  await expect(next).toBeDisabled();
  await expect(next.locator('img[data-art-id="ui/stage-skins/practice-next"]')).toBeVisible();
  await expect(page.locator('img.r1-learning-mascot')).toBeVisible();
  const fits = await page.locator('.practice-lesson-art,.slot,.tile,.r1-orange-next').evaluateAll(nodes =>
    nodes.every(n => {
      const b = n.getBoundingClientRect();
      return b.left >= -1 && b.right <= innerWidth + 1 && b.top >= -1 && b.bottom <= innerHeight + 1
        && (!n.matches('.slot,.tile') || (b.width >= 71.5 && b.height >= 71.5));
    }));
  expect(fits).toBe(true);
});
