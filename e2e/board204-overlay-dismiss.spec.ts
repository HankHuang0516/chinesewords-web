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

async function showRestReminder(page: import('@playwright/test').Page) {
  await page.clock.install();
  await page.goto('./#/');
  await expect(page.getByTestId('lesson-card').first()).toBeVisible();
  const banner = page.getByTestId('rest-banner');
  // 模擬前景遊玩；55 秒互動一次，不跨過 60 秒閒置門檻。
  for (let i = 0; i < 13; i++) {
    await page.evaluate(() => document.querySelector('main')!.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true })));
    await page.clock.runFor(55_000);
  }
  await expect(banner).toHaveCount(0);
  await page.evaluate(() => document.querySelector('main')!.dispatchEvent(
    new PointerEvent('pointerdown', { bubbles: true })));
  await page.clock.runFor(10_000);
  await expect(banner).toBeVisible();
  return banner;
}

test('休息提醒點文字消失，保留原畫面', async ({ page }) => {
  const banner = await showRestReminder(page);
  await banner.locator('p').first().click();
  await expect(banner).toHaveCount(0);
  await expect(page).toHaveURL(/#\/$/);
});

test('休息提醒的按鈕可用鍵盤關閉', async ({ page }) => {
  const banner = await showRestReminder(page);
  await banner.getByTestId('rest-dismiss').press('Enter');
  await expect(banner).toHaveCount(0);
  await expect(page).toHaveURL(/#\/$/);
});

for (const mode of ['mouse', 'touch'] as const) {
  test(`休息提醒：${mode} 第一下只關閉，第二下才進課程`, async ({ page }, info) => {
    test.skip(mode === 'touch' && !info.project.use.hasTouch, '需觸控設定');
    const banner = await showRestReminder(page);
    const lesson = page.getByTestId('lesson-card').first();
    const press = () => mode === 'touch' ? lesson.tap() : lesson.click();
    await press();
    await expect(banner).toHaveCount(0);
    await expect(page).toHaveURL(/#\/$/, { timeout: 1000 });
    await press();
    await expect(page).toHaveURL(/#\/lesson\/bpmf-01$/);
  });
}

test('意見回饋對話框點外消失，不誤觸底下', async ({ page }) => {
  await page.goto('./#/parent');
  await page.getByTestId('btn-parent-feedback').scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  await page.getByTestId('btn-parent-feedback').tap();
  await page.waitForTimeout(800);
  if (await page.getByTestId('parent-feedback-sheet').count() === 0) await page.getByTestId('btn-parent-feedback').tap();
  await expect(page.getByTestId('parent-feedback-sheet')).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(page.getByTestId('parent-feedback-sheet')).toHaveCount(0);
  await expect(page).toHaveURL(/#\/parent/);
  await page.waitForTimeout(800);
  await page.getByTestId('btn-parent-feedback').tap();
  await expect(page.getByTestId('parent-feedback-sheet')).toBeVisible();
});

test('福利社對話框點外消失，不誤觸底下', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('bpmf-progress', JSON.stringify({ version: 1, chars: {},
      quizStars: { 'bpmf-02': [3,3,3,3], 'bpmf-03': [3,3,3,3], 'bpmf-04': [3,3,3,3], 'bpmf-05': [3], 'bpmf-06': [3] },
      quizMistakes: [], storyRead: {}, totalSeconds: 0 }));
  });
  await page.goto('./#/');
  const locked = page.locator('[data-support-locked="true"]').first();
  await locked.scrollIntoViewIfNeeded();
  await locked.click();
  await expect(page.getByTestId('support-dialog')).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(page.getByTestId('support-dialog')).toHaveCount(0);
  await expect(page).toHaveURL(/#\/$/);
});
