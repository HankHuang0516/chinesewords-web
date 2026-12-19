import { expect, test } from '@playwright/test';

test('未解鎖故事的提示牌清楚可讀，而且能返回地圖', async ({ page }) => {
  if ((page.viewportSize()?.width ?? 1024) < 760) await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('./#/lesson/k1-00/story');
  const panel = page.getByTestId('locked-story-panel');
  await expect(panel.getByRole('heading', { name: '故事書還沒開啟' })).toBeVisible();
  const copy = panel.getByText('先完成這一課的生字和小測驗，就能讀故事。', { exact: true });
  await expect(copy).toBeVisible();
  const bounds = await panel.boundingBox();
  const label = await copy.boundingBox();
  expect(bounds).not.toBeNull();
  expect(label).not.toBeNull();
  expect(await copy.evaluate(node => parseFloat(getComputedStyle(node).fontSize))).toBeGreaterThanOrEqual(16);
  expect(label!.x - bounds!.x).toBeGreaterThanOrEqual(6);
  expect(label!.y - bounds!.y).toBeGreaterThanOrEqual(6);
  expect(bounds!.x + bounds!.width - label!.x - label!.width).toBeGreaterThanOrEqual(6);
  expect(bounds!.y + bounds!.height - label!.y - label!.height).toBeGreaterThanOrEqual(6);
  await panel.getByRole('button', { name: '回地圖' }).click();
  await expect(page).toHaveURL(/#\/lesson\/k1-00$/);
  await expect(page.locator('.clay-lesson-map')).toBeVisible();
});
