import { unlockQuizzesForTest } from './story-progress-fixture';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';

const lesson = JSON.parse(readFileSync('public/content/k1-01.json', 'utf8')) as Lesson;
const variant = (project: string) => project === 'mobile' ? 'phone' : 'tablet';

async function expectArt(page: Page, id: string) {
  const bg = page.getByTestId('screen-bg');
  await expect(bg).toHaveAttribute('data-bg-id', id);
  await expect.poll(() =>
    bg.locator('img').evaluate((img) => img instanceof HTMLImageElement && img.naturalWidth > 0),
  ).toBe(true);
}

async function drop(page: Page, char: string) {
  const tile = page.locator(`[data-testid="tile"][data-char="${char}"]`).first();
  const slot = page.getByTestId('slot').first();
  await tile.scrollIntoViewIfNeeded();
  const t = await tile.boundingBox(), s = await slot.boundingBox();
  if (!t || !s) throw new Error('找不到測驗字卡或空格');
  await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2);
  await page.mouse.down();
  await page.mouse.move(s.x + s.width / 2, s.y + s.height / 2, { steps: 12 });
  await page.mouse.up();
}

test('載入與下載失敗顯示核准的背景，返回鍵不被擋', async ({ page }, testInfo) => {
  let release: () => void = () => {};
  const queued = new Promise<void>((done) => { release = done; });
  await page.route('**/content/index.json', async (route) => {
    await queued;
    await route.fulfill({ status: 404 });
  });
  await page.goto('./#/');
  try {
    await expectArt(page, `bg/load-loading-${variant(testInfo.project.name)}`);
  } finally {
    release();
  }
  await expectArt(page, `bg/load-error-${variant(testInfo.project.name)}`);
  await expect(page.getByTestId('btn-error-home')).toBeVisible();
});

test('離線時保留原本的載入流程並顯示離線背景', async ({ page }, testInfo) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'onLine', { value: false }));
  await page.route('**/content/index.json', (route) => route.fulfill({ status: 503 }));
  await page.goto('./#/');
  await expectArt(page, `bg/load-offline-${variant(testInfo.project.name)}`);
  await expect(page.getByTestId('btn-loading-home')).toBeVisible();
});

test('測驗錯誤、答對及結算只換背景，仍依原規則扣心與計星', async ({ page }, testInfo) => {
  await unlockQuizzesForTest(page, 'k1-01');
  await page.goto('./#/lesson/k1-01/quiz/0');
  const size = variant(testInfo.project.name);
  await expectArt(page, `bg/quiz-${size}`);
  const items = lesson.quizzes[0].items;
  await drop(page, items[0].options.find((char) => char !== items[0].answer)!);
  await expectArt(page, `bg/quiz-wrong-${size}`);
  await expect(page.getByTestId('hearts')).toHaveAttribute('data-hearts', '4');
  for (const item of items) {
    if (item !== items[0]) await expectArt(page, `bg/quiz-${size}`);
    await drop(page, item.answer);
    await expectArt(page, `bg/quiz-correct-${size}`);
    await page.getByTestId('btn-next').click();
  }
  await expectArt(page, `bg/quiz-result-${size}`);
  await expect(page.getByTestId('quiz-stars')).toHaveAttribute('data-stars', '2');
  await page.getByRole('button', { name: '回地圖' }).click(); // 看板 #982：回地圖在左上返回鈕
  // Hank #120: map screens intentionally use the non-road home scene;
  // the requested map background is still recorded on the element.
  await expect(page.getByTestId('screen-bg')).toHaveAttribute('data-requested-bg-id', `bg/map-k1-01-${size}`);
  await expectArt(page, `bg/home-${size}`);
});

test('缺少未完成圖示，不會擋住換題後有效的完成圖示', async ({ page }) => {
  await unlockQuizzesForTest(page, 'k1-01');
  await page.route('**/art/ui/stage-skins/quiz-dot-todo.webp', (route) => route.fulfill({ status: 404 }));
  await page.goto('./#/lesson/k1-01/quiz/0');
  const dots = page.getByTestId('quiz-progress').locator('.clay-quiz-track > *');
  await expect(dots.nth(1)).toHaveClass(/art-placeholder/);
  await drop(page, lesson.quizzes[0].items[0].answer);
  await page.getByTestId('btn-next').click();
  await expect(dots.nth(1)).toHaveAttribute('data-art-id', 'ui/stage-skins/quiz-dot-done');
  await expect.poll(() => dots.nth(1).evaluate((element) =>
    element instanceof HTMLImageElement && element.naturalWidth > 0)).toBe(true);
  await expect(dots.nth(2)).toHaveClass(/art-placeholder/);
});
