import { expect, test } from '@playwright/test';
import { unlockQuizzesForTest } from './story-progress-fixture';

// 看板 #998：測驗放錯卡邊念邊動畫移回原位（配音待 Mac 確認，先驗動畫與防連點）。
test('#998 放錯卡動畫移回原位、期間防連點', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await unlockQuizzesForTest(page, 'k1-01');
  await page.goto('./#/lesson/k1-01/quiz/1');
  const slot = page.getByTestId('slot').first();
  await expect(slot).toBeVisible();
  const answer = await slot.getAttribute('data-expected');
  const wrong = page.locator(`[data-testid="tile"]:not([data-char="${answer}"])`).first();
  const wrongChar = await wrong.getAttribute('data-char');
  const from = (await wrong.boundingBox())!;
  const to = (await slot.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
  await page.mouse.up();
  const returning = page.getByTestId('tile-returning');
  await expect(returning).toBeVisible();
  await expect(returning).toHaveAttribute('data-char', wrongChar!);
  const mid = (await returning.boundingBox())!;
  // 動畫中連點正確卡不應被放進格子
  const correct = page.locator(`[data-testid="tile"][data-char="${answer}"]`);
  const cFrom = (await correct.boundingBox())!;
  await page.mouse.move(cFrom.x + cFrom.width / 2, cFrom.y + cFrom.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(slot).toHaveAttribute('data-filled', 'false');
  await expect(returning).toBeHidden({ timeout: 3000 });
  console.log('998-return', JSON.stringify({ wrongChar, answer, midY: Math.round(mid.y) }));
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('#998 單空格點字卡直接判對錯', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await unlockQuizzesForTest(page, 'k1-01');
  await page.goto('./#/lesson/k1-01/quiz/1');
  const slot = page.getByTestId('slot').first();
  await expect(slot).toBeVisible();
  const answer = await slot.getAttribute('data-expected');
  const wrong = page.locator(`[data-testid="tile"]:not([data-char="${answer}"])`).first();
  await wrong.click();
  await expect(page.getByTestId('tile-returning')).toBeVisible();
  await expect(slot).toHaveAttribute('data-filled', 'false');
  await expect(page.getByTestId('tile-returning')).toBeHidden({ timeout: 3000 });
  await page.locator(`[data-testid="tile"][data-char="${answer}"]`).click();
  await expect(slot).toHaveAttribute('data-filled', 'true');
});
