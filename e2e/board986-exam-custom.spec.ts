import { expect, test } from '@playwright/test';

// 看板 #986：總複習選範圍加家長客製化，可挑某幾課來考。
test('#986 客製化挑課：0課提示、全選/清除、勾選保留', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#/exam-review');
  await expect(page.getByTestId('exam-select')).toBeVisible();
  // 現有特定選項保留
  await expect(page.getByTestId('exam-kind-final')).toBeVisible();
  await page.getByTestId('exam-kind-custom').click();
  await expect(page.getByTestId('exam-custom-picker')).toBeVisible();
  await expect(page.getByTestId('exam-custom-hint')).toBeVisible();
  await expect(page.getByTestId('exam-start')).toBeDisabled();
  // 全選 / 清除
  await page.getByTestId('exam-custom-all').click();
  await expect(page.getByTestId('exam-custom-summary')).toContainText('已勾');
  await expect(page.getByTestId('exam-start')).toBeEnabled();
  await page.getByTestId('exam-custom-clear').click();
  await expect(page.getByTestId('exam-custom-summary')).toContainText('已勾 0 課');
  await expect(page.getByTestId('exam-start')).toBeDisabled();
  // 只勾 1 課開始，返回選範圍勾選保留
  await page.getByTestId('exam-lesson-1').click();
  await expect(page.getByTestId('exam-custom-summary')).toContainText('已勾 1 課');
  await page.getByTestId('exam-start').click();
  await expect(page.getByTestId('dictation-board')).toBeVisible();
  await expect(page.getByTestId('exam-progress')).toContainText('家長客製化（第1課）');
  await page.getByTestId('btn-dictation-back').click();
  await expect(page.getByTestId('exam-select')).toBeVisible();
  await expect(page.getByTestId('exam-lesson-1')).toHaveAttribute('aria-pressed', 'true');
  // muse-5 E2E 退回項：返回後「繼續上次進度」長標籤不可切字/溢出
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('#986 按鈕最小 56px、360 無水平溢出', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('./#/exam-review');
  await page.getByTestId('exam-kind-custom').click();
  const m = await page.evaluate(() => {
    const btns = [...document.querySelectorAll<HTMLElement>(
      '[data-testid^="exam-lesson-"],[data-testid="exam-custom-all"],[data-testid="exam-custom-clear"],[data-testid="exam-kind-custom"]')];
    return {
      minH: Math.min(...btns.map((b) => b.getBoundingClientRect().height)),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  console.log('986-size', JSON.stringify(m));
  expect(m.minH).toBeGreaterThanOrEqual(56);
  expect(m.overflow).toBeLessThanOrEqual(0);
});
