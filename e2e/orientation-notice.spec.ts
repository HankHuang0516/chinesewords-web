import { unlockQuizzesForTest } from './story-progress-fixture';
import { expect, test } from '@playwright/test';

test('手機橫放阻擋操作，轉直後保留同一題', async ({page}, testInfo) => {
  await unlockQuizzesForTest(page, 'k1-01');
  test.skip(testInfo.project.name !== 'mobile');
  await page.setViewportSize({ width:390, height:844 });
  await page.goto('./#/lesson/k1-01/quiz/0');
  const progress = page.getByTestId('quiz-progress');
  await expect(progress).toContainText('第 1 題');
  await page.setViewportSize({ width:844, height:390 });
  const dialog = page.getByTestId('orientation-notice');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading')).toHaveText('請把手機轉直');
  await expect(dialog.locator('img')).toBeVisible();
  // 連按兩次 Esc（手機的返回）瀏覽器會直接關掉對話框，要自己再打開。
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  expect((await dialog.locator('img').boundingBox())!.height).toBeGreaterThan(60);
  await expect(dialog.getByRole('button')).toBeInViewport({ ratio:1 });
  const covered = await page.getByTestId('tile').first().evaluate(el => {
    const bubble = el.getBoundingClientRect();
    return document.elementFromPoint(bubble.x+bubble.width/2,bubble.y+bubble.height/2) !== el;
  });
  expect(covered).toBeTruthy();
  await page.setViewportSize({ width:390, height:844 });
  await expect(dialog).toHaveCount(0);
  await expect(progress).toContainText('第 1 題');
  await expect(page.getByTestId('tile').first()).toBeInViewport({ ratio:1 });
});

test('橫著打開測驗，只念「請把手機轉直」', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile');
  await unlockQuizzesForTest(page, 'k1-01');
  await page.addInitScript(() => {
    const played: string[] = [];
    Object.assign(window, { played });
    HTMLMediaElement.prototype.play = function () { played.push(this.src.replace(/^.*\//, '')); return Promise.resolve(); };
  });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('./#/lesson/k1-01/quiz/0');
  await expect(page.getByTestId('orientation-notice')).toBeVisible();
  await expect(page.getByTestId('quiz-progress')).toBeAttached();
  await page.waitForTimeout(1500);
  const played = await page.evaluate(() => (window as unknown as { played: string[] }).played);
  expect(played).toHaveLength(1);
  expect(played[0]).toContain('common-prompt-1029-07');
});
