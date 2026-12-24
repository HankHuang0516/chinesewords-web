import { expect, test } from '@playwright/test';

// 看板 #979：1) 家長頁沒玩過也太長、清除進度在最底；
// 2) 總複習開始寫後返回跳過選範圍直接回首頁；「去重後」改白話。
test('#979 家長頁沒玩過：課次收合、清除進度不用捲整份課表', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#/parent');
  const clear = page.getByTestId('btn-clear-progress');
  await expect(clear).toBeVisible();
  const m = await page.evaluate(() => {
    const btn = document.querySelector('[data-testid="btn-clear-progress"]')!;
    const r = btn.getBoundingClientRect();
    return {
      pageH: document.documentElement.scrollHeight,
      clearTop: Math.round(r.top + window.scrollY),
      clearH: Math.round(r.height),
      lessonSections: document.querySelectorAll('[data-testid="parent-lesson"]').length,
    };
  });
  console.log('979-parent', JSON.stringify(m));
  // 沒玩過：預設不列出全部課次，頁高不應是好幾萬像素
  expect(m.pageH).toBeLessThan(6000);
  expect(m.clearH).toBeGreaterThanOrEqual(56);
});

test('#979 總複習開始寫後返回先回選範圍、再返回才回首頁', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#/exam-review');
  await expect(page.getByTestId('exam-select')).toBeVisible();
  await expect(page.getByText(/去重後/)).toHaveCount(0);
  await page.getByTestId('exam-start').click();
  await expect(page.getByTestId('dictation-board')).toBeVisible();
  // 畫面返回（白紙頁左上）→ 選範圍，保留選擇
  await page.getByTestId('btn-dictation-back').click();
  await expect(page.getByTestId('exam-select')).toBeVisible();
  // 再開始寫，瀏覽器返回 → 選範圍
  await page.getByTestId('exam-start').click();
  await expect(page.getByTestId('dictation-board')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('exam-select')).toBeVisible();
  // 再返回 → 首頁（離開總複習）
  await page.goBack();
  await expect(page.getByTestId('exam-select')).toHaveCount(0);
});
