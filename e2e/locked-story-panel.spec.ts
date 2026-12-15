import { expect, test } from '@playwright/test';

test('未解鎖故事的提示牌清楚可讀，而且能返回地圖', async ({page}, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({width:360,height:640});
  await page.goto('./#/lesson/k1-00/story');
  const panel = page.getByRole('region', {name:'故事書還沒開啟'});
  await expect(panel).toBeVisible();
  const copy = panel.getByText('先完成這一課的生字和小測驗，就能讀故事。');
  await expect(copy).toBeVisible();
  expect(await copy.evaluate(n => {
    const parent = n.closest('section')!;
    const bounds = parent.getBoundingClientRect();
    const label = n.getBoundingClientRect();
    return parseFloat(getComputedStyle(n).fontSize) >= 16 &&
      getComputedStyle(parent).backgroundColor === 'rgb(255, 245, 222)' &&
      label.left >= bounds.left + 6 && label.right <= bounds.right - 6 &&
      label.top >= bounds.top + 6 && label.bottom <= bounds.bottom - 6;
  })).toBe(true);
  await panel.getByRole('button', {name:'回地圖'}).click();
  await expect(page.locator('.clay-lesson-map')).toBeVisible();
});
