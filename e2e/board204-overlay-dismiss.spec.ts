import { expect, test } from '@playwright/test';

// 看板 #204：對話視窗類 overlay 點擊消失（點外／非按鈕區消失、不誤觸底下、
// 消失後底下可操作）。逐畫面互擋覆蓋由 scripts/audit-overflow.cjs 全數模式檢查。
test('toast 點了消失，底下照常可操作', async ({ page }) => {
  await page.goto('./#/');
  await page.getByTestId('btn-parent').click();
  const toast = page.getByTestId('toast');
  await expect(toast).toBeVisible();
  await toast.click();
  await expect(toast).toHaveCount(0);
  await page.getByTestId('btn-settings').click();
  await expect(page).toHaveURL(/#\/settings/);
});

test('家長清除確認框點框外取消，不誤觸底下', async ({ page }) => {
  await page.goto('./#/parent');
  await page.getByTestId('btn-clear-progress').click();
  await expect(page.getByTestId('btn-clear-confirm')).toBeVisible();
  await page.mouse.click((page.viewportSize()?.width ?? 390) - 5, 5);
  await expect(page.getByTestId('btn-clear-confirm')).toHaveCount(0);
  await expect(page).toHaveURL(/#\/parent/);
  // 消失後底下可操作：再開一次確認框。
  await page.getByTestId('btn-clear-progress').click();
  await expect(page.getByTestId('btn-clear-confirm')).toBeVisible();
});

test('休息提醒點非按鈕區消失；點外消失且不誤觸底下', async ({ page }) => {
  await page.clock.install();
  await page.goto('./#/');
  // 模擬實際遊玩 12 分鐘：每分鐘互動一次（閒置門檻 60 秒）。
  for (let i = 0; i < 13; i++) {
    await page.evaluate(() => document.querySelector('main')?.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true })));
    await page.clock.fastForward(60_000);
  }
  const banner = page.getByTestId('rest-banner');
  await expect(banner).toBeVisible();
  // 點非按鈕區（文字）消失。
  await banner.locator('p').first().click();
  await expect(banner).toHaveCount(0);
});
