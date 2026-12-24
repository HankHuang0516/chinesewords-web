import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { unlockQuizzesForTest } from './story-progress-fixture';
import type { Lesson } from '../src/data/types';

// 看板 #982（Hank #458）：測驗完成左邊重做、右邊下一關，不回地圖。
async function finishQuiz(page: Page) {
  for (let i = 0; i < 10; i++) {
    if (await page.getByTestId('quiz-finished').isVisible().catch(() => false)) break;
    const slot = page.getByTestId('slot');
    const answer = await slot.getAttribute('data-expected');
    await page.locator(`[data-testid="tile"][data-char="${answer}"]`).first().click();
    await slot.click();
    await page.getByTestId('btn-next').click();
  }
  await expect(page.getByTestId('quiz-finished')).toBeVisible();
}

test('完成畫面左再玩一次、右下一關，按下一關直接進下一站不經地圖', async ({ page }) => {
  await unlockQuizzesForTest(page, 'k1-01');
  await page.goto('./#/lesson/k1-01/quiz/0');
  await finishQuiz(page);
  const replay = page.getByTestId('btn-replay');
  const next = page.getByTestId('btn-next-stage');
  await expect(replay).toContainText('再玩一次');
  await expect(next).toContainText('下一關');
  const rb = (await replay.boundingBox())!;
  const nb = (await next.boundingBox())!;
  expect(rb.x + rb.width).toBeLessThanOrEqual(nb.x + 1);
  expect(rb.height).toBeGreaterThanOrEqual(56);
  expect(nb.height).toBeGreaterThanOrEqual(56);
  await next.click();
  await expect(page).toHaveURL(/#\/lesson\/k1-01\/char\//);
  await page.goBack();
  await expect(page.getByTestId('quiz-finished')).toBeVisible();
});

test('最後一個測驗且下一站未解鎖時右鈕明寫回地圖，不假裝下一關', async ({ page }) => {
  const lesson = JSON.parse(readFileSync('public/content/k1-01.json', 'utf8')) as Lesson;
  const last = lesson.quizzes.length - 1;
  await unlockQuizzesForTest(page, 'k1-01');
  await page.goto(`./#/lesson/k1-01/quiz/${last}`);
  await finishQuiz(page);
  // 只學完生字、其他測驗未過：題庫／故事未解鎖，右鈕須是回地圖。
  await expect(page.getByTestId('btn-next-stage')).toHaveCount(0);
  await expect(page.getByTestId('btn-back-map')).toContainText('回地圖');
  const rb = (await page.getByTestId('btn-replay').boundingBox())!;
  const mb = (await page.getByTestId('btn-back-map').boundingBox())!;
  expect(rb.x + rb.width).toBeLessThanOrEqual(mb.x + 1);
});
