import { expect, test } from '@playwright/test';

test('播放筆順時只有按鈕下面的「筆順」，沒有第二塊「看筆順」；換寫字才出現提示', async ({page}) => {
  await page.goto('./#/lesson/k1-01/char/%E6%8B%8D/stroke');
  await expect(page.getByTestId('btn-replay')).toContainText('筆順');
  const hint = page.locator('.stroke-hint');
  await expect(hint).toBeHidden();
  await expect(page.getByText('看筆順', { exact: true })).toHaveCount(0);
  await page.getByTestId('btn-rewrite').click();
  await expect(hint).toBeVisible();
  // 第一次進來先提示跟著手指寫，動手以後換成「換你寫寫看」
  await expect(hint).toContainText('跟著手指，寫第一筆');
  await page.getByTestId('writer-box').click();
  await expect(hint).toContainText('換你寫寫看');
});
