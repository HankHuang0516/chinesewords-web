import { expect, test } from '@playwright/test';

for (const flow of ['map-home', 'stroke-map', 'settings-home']) {
  test(`快速連點返回 ${flow} 只回一站`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('chinesewords-voice-note-seen', '1'));
    await page.goto('./#/');
    if (flow === 'settings-home') {
      await page.getByTestId('btn-settings').click();
      await expect(page.getByRole('button', { name: '回首頁', exact: true })).toBeVisible();
    } else {
      await page.locator('[data-testid=lesson-card][data-lesson=k1-01]').click();
      await expect(page.getByTestId('station').first()).toBeVisible();
    }
    if (flow === 'stroke-map') {
      await page.locator('[data-testid=station][data-char=拍]').click();
      await expect(page.getByTestId('writer-box')).toBeVisible();
    }
    const back = flow === 'stroke-map' ? page.getByTestId('btn-flow-back') : page.getByRole('button', { name: '回首頁', exact: true });
    await back.evaluate(el => { (el as HTMLElement).click(); (el as HTMLElement).click(); })
      .catch(error => { if (!String(error).includes('Execution context was destroyed')) throw error; });
    await page.waitForTimeout(850);
    await expect(page).toHaveURL(flow === 'stroke-map' ? /#\/lesson\/k1-01$/ : /#\/$/);
    if (flow === 'stroke-map') {
      await expect(page.getByTestId('station').first()).toBeVisible();
      await page.getByRole('button', { name: '回首頁', exact: true }).click();
      await expect(page).toHaveURL(/#\/$/);
    }
    await expect(page.locator('[data-testid=lesson-card][data-lesson=k1-01]')).toBeVisible();
    await page.locator('[data-testid=lesson-card][data-lesson=k1-01]').click();
    await expect(page.getByTestId('station').first()).toBeVisible();
  });
}
