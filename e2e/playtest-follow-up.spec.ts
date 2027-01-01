import { expect, test } from '@playwright/test';
import { unlockStoriesForTest } from './story-progress-fixture';

test('網址不能跳過故事前置，錯誤網址修正回首頁', async ({page}) => {
  await page.goto('./#/lesson/k1-01/story');
  await expect(page.getByTestId('locked-story')).toBeVisible();
  await expect(page.getByTestId('story-page')).toHaveCount(0);
  await page.getByRole('button',{name:'回地圖'}).click();
  await expect(page).toHaveURL(/#\/lesson\/k1-01$/);
  await page.goto('./#/abc');
  await expect(page).toHaveURL(/#\/$/);
});

test('故事標點不單獨換行，地圖星槽符合兩個測驗', async ({page}) => {
  await unlockStoriesForTest(page,'k1-01');
  await page.goto('./#/lesson/k1-01');
  await expect(page.getByTestId('map-star-slots').locator('img')).toHaveCount(6);
  await page.goto('./#/lesson/k1-01/story');
  await expect(page.locator('.story-words .ruby-group').first()).toBeVisible();
  for(let i=0;i<4;i++) await page.getByTestId('btn-next-page').click();
  await expect(page.getByTestId('story-done')).toBeVisible({ timeout: 60000 });
  await page.getByTestId('btn-back-map').click();
  await expect(page.getByRole('button',{name:'繼續這一課'})).toHaveCount(0);
});

test('裝置斷網時顯示清楚提示，不阻擋返回', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(navigator,'onLine',{value:false}));
  await page.route('**/content/k1-01.json', route => route.abort('internetdisconnected'));
  await page.goto('./#/lesson/k1-01');
  await expect(page.getByText('目前沒有網路')).toBeVisible();
  await page.getByTestId('btn-loading-home').click();
  await expect(page).toHaveURL(/#\/$/);
});
