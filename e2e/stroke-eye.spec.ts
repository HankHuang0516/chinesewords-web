import { expect, test } from '@playwright/test';

test('黏土筆順顯示正式 40px 眼睛圖，切換書寫後不顯示', async ({page}) => {
  await page.goto('./#/lesson/k1-01/char/%E6%8B%8D/stroke');
  const eye = page.locator('.stroke-hint img[data-art-id="ui/eye"]');
  await expect(eye).toBeVisible();
  await expect.poll(() => eye.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  expect((await eye.boundingBox())!.width).toBeGreaterThanOrEqual(39);
  if (process.env.CLAY_FIELD_SHOTS && page.viewportSize()?.width === 1024) {
    await page.screenshot({path:`${process.env.CLAY_FIELD_SHOTS}/stroke-1024.png`});
  }
  await page.getByTestId('btn-rewrite').click();
  await expect(eye).toHaveCount(0);
});
