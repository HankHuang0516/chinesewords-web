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
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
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
