import { imageToStroke, strokeToMap } from './bpmf-image-flow';
import { expect, test } from '@playwright/test';
import { BACK_BURST_MS } from '../src/navigation/back-burst';

const lesson = 'bpmf-10';

test('首頁進課再按瀏覽器上一頁，仍回到 App 首頁', async ({ page }) => {
  await page.route('**/qa-previous', route => route.fulfill({
    contentType: 'text/html; charset=utf-8',
    body: '<!doctype html><meta charset="utf-8"><a href="/AiHankApps/bpmf/#/">開啟幼稚園ㄅㄆㄇ</a>',
  }));
  await page.goto('/qa-previous');
  await page.getByRole('link', { name: '開啟幼稚園ㄅㄆㄇ' }).click();
  await page.locator('[data-testid=lesson-card][data-lesson=' + lesson + ']').click();
  await expect(page.getByTestId('station').first()).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/AiHankApps\/bpmf\/#\/$/);
  await expect(page.getByTestId('lesson-card').first()).toBeVisible();
});

test('退出筆順後按一次上一頁回首頁，前進不重開筆順', async ({ page }) => {
  await page.goto('./#/');
  await page.locator('[data-testid=lesson-card][data-lesson=' + lesson + ']').click();
  await page.getByTestId('station').first().click();
  await imageToStroke(page);
  await strokeToMap(page);
  await expect(page.getByTestId('station').first()).toHaveAttribute('data-state', 'current');
  // 這裡測的是刻意再退一次；0.3 秒內的第二下會當成連按留在地圖。
  await page.waitForTimeout(BACK_BURST_MS + 50);
  await page.goBack();
  await expect(page).toHaveURL(/\/AiHankApps\/bpmf\/#\/$/);
  await expect(page.getByTestId('lesson-card').first()).toBeVisible();
  await page.goForward();
  await expect(page.getByTestId('station').first()).toBeVisible();
  await page.goForward();
  await expect(page.getByTestId('station').first()).toBeVisible();
  await expect(page.getByTestId('writer-box')).toHaveCount(0);
});

test('直接開筆順時，畫面返回仍能回該課地圖', async ({ page }) => {
  await page.goto('./#/lesson/' + lesson + '/char/' + encodeURIComponent('ㄣ') + '/stroke');
  await expect(page.getByTestId('writer-box')).toBeVisible();
  await strokeToMap(page);
  await expect(page).toHaveURL(/#\/lesson\/bpmf-10$/);
  await expect(page.getByTestId('station').first()).toHaveAttribute('data-state','current');
});
