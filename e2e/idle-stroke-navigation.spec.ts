import { BACK_BURST_MS } from '../src/navigation/back-burst';
import { expect, test, type Page } from '@playwright/test';

async function enterStroke(page: Page) {
  await page.goto('./#/');
  await page.locator('[data-testid="lesson-card"][data-lesson="k1-01"]').click();
  const stations = page.getByTestId('station');
  await expect(stations.first()).toHaveAttribute('data-state','current');
  await expect(stations.nth(1)).toBeDisabled();
  await stations.first().click();
  await expect(page.getByTestId('writer-box')).toBeVisible();
  return stations;
}

test('筆順未寫就回地圖，重新整理不會把字標成已學',async ({page})=>{
  const stations = await enterStroke(page);
  await page.getByTestId('btn-flow-back').click();
  await expect(stations.first()).toHaveAttribute('data-state','current');
  await page.reload();
  await expect(stations.first()).toHaveAttribute('data-state','current');
  await expect(stations.nth(1)).toBeDisabled();
});

test('筆順用畫面返回地圖後，瀏覽器上一頁不重開剛退出的筆順',async ({page})=>{
  await enterStroke(page);
  await page.getByTestId('btn-flow-back').click();
  await expect(page.getByTestId('station').first()).toBeVisible();
  // 刻意再退一次；0.3 秒內的第二下會當成連按，留在地圖。
  await page.waitForTimeout(BACK_BURST_MS + 50);
  await page.goBack();
  await expect.poll(()=>new URL(page.url()).hash,{timeout:2500}).toBe('#/');
  await expect(page.getByTestId('lesson-card').first()).toBeVisible();
  await page.goForward({ waitUntil: 'commit' });
  await expect(page).toHaveURL(/#\/lesson\/k1-01$/);
  await page.goForward({ waitUntil: 'commit' });
  await expect(page).toHaveURL(/#\/lesson\/k1-01$/);
  await expect(page.getByTestId('writer-box')).toHaveCount(0);
});
