import { expect, test } from '@playwright/test';

test('關於頁讀同層 BUILD.txt 的第二行，顯示本版台灣時間', async ({page}) => {
  await page.route('**/AiHankApps/chinesewords/BUILD.txt', route => route.fulfill({
    status:200,
    contentType:'text/plain',
    body:'source: app branch fake-sha\r\nbuilt: 2026-12-15 17:42 +0800\r\nbuilt: 1900-01-01 00:00 +0800',
  }));
  await page.goto('./#/about');
  await expect(page.getByTestId('about-build')).toHaveText('本版更新：2026-12-15 17:42（台灣時間）');
});

test('版本檔不存在或網站改回傳 HTML 時不猜測更新時間', async ({page}) => {
  await page.route('**/AiHankApps/chinesewords/BUILD.txt', route =>
    route.fulfill({status:200, contentType:'text/html', body:'<!doctype html>\n<html><body>App</body></html>'}));
  await page.goto('./#/about');
  await expect(page.getByTestId('about-build')).toHaveText('目前無法讀取本版更新時間');
  await page.getByRole('button',{name:'回首頁'}).click();
  await expect(page).not.toHaveURL(/#\/about$/);
});
