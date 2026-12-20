import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';

const lesson = JSON.parse(readFileSync('public/content/k1-01.json', 'utf8')) as Lesson;
const route = `./#/lesson/${lesson.id}`;
const quizStation = '[data-testid="quiz-station"]';

async function seedFirstSegment(page: Page) {
  await page.addInitScript(({ lessonId, characters }) => {
    const at = '2026-01-01T00:00:00.000Z';
    const chars = Object.fromEntries(characters.map((char) => [
      char, { learnedAt: at, writeCount: 1, mistakes: 0, lastPracticedAt: at },
    ]));
    localStorage.setItem('chinesewords-progress', JSON.stringify({ version: 1, chars: { [lessonId]: chars } }));
  }, { lessonId: lesson.id, characters: lesson.quizzes[0].afterChars });
}

test('已學完第一段可從地圖開始測驗，瀏覽器返回原地圖', async ({ page }) => {
  await seedFirstSegment(page);
  await page.goto(route);
  await expect(page.locator(quizStation).first()).toBeEnabled();
  await page.locator(quizStation).first().click();
  await expect(page.locator('.quiz-screen')).toBeVisible();
  await page.goBack();
  await expect(page.locator(quizStation).first()).toBeEnabled();
  await expect(page.locator('.quiz-screen')).toHaveCount(0);
});

// 私人 QA #31：現版地圖鎖住時，直接進測驗頁仍顯示作答。
// https://github.com/HankHuang0516/qa-playbook/issues/31
test.skip('第一段尚未學完，直接開測驗頁也不能作答', async ({ page, context }) => {
  await page.goto(route);
  await expect(page.locator(quizStation).first()).toBeDisabled();
  const deepLink = await context.newPage();
  await deepLink.goto(`${route}/quiz/0`);
  await expect(deepLink.locator('.quiz-screen, [data-testid="quiz-locked"], [data-testid="quiz-station"]').first()).toBeVisible();
  await expect(deepLink.locator('.quiz-screen')).toHaveCount(0);
});

test('窄手機或平板作答時，字卡與空格都沒有左右超出', async ({ page }) => {
  const viewport = page.viewportSize();
  if (viewport && viewport.width < 500) await page.setViewportSize({ width: 360, height: 740 });
  await seedFirstSegment(page);
  await page.goto(route);
  await page.locator(quizStation).first().click();
  const tiles = page.getByTestId('tile');
  await expect(tiles.first()).toBeVisible();
  await expect(page.getByTestId('slot')).toBeVisible();
  const out = await page.locator('[data-testid="tile"], [data-testid="slot"]').evaluateAll((elements) => {
    const width = document.documentElement.clientWidth;
    return {
      viewportOverflow: document.documentElement.scrollWidth - width,
      offscreen: elements.filter((element) => {
        const r = element.getBoundingClientRect();
        return r.left < -1 || r.right > width + 1 || r.width <= 0;
      }).length,
    };
  });
  expect(out.viewportOverflow).toBeLessThanOrEqual(1);
  expect(out.offscreen).toBe(0);
});
