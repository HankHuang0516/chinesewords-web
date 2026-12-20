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

// 待 qa-playbook #32 修正才啟用：https://github.com/HankHuang0516/qa-playbook/issues/32
test.skip('筆順用畫面返回地圖後，瀏覽器上一頁不重開剛退出的筆順',async ({page})=>{
  await enterStroke(page);
  await page.getByTestId('btn-flow-back').click();
  await expect(page.getByTestId('station').first()).toBeVisible();
  await page.goBack();
  await expect.poll(()=>new URL(page.url()).hash,{timeout:2500}).toBe('#/');
  await expect(page.getByTestId('lesson-card').first()).toBeVisible();
});
