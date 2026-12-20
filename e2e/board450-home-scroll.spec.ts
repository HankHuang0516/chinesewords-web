import { expect, test } from '@playwright/test';

// 看板 #450（#365 基準缺陷）：首頁捲到底點第 10 關，課頁按「回首頁」
// 必須回到同一個捲動位置（diff 0），不能歸零。
for (const viewport of [
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]) {
  test(`首頁返回捲動精確還原 ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => {
      if (m.type() === 'error' && !m.location().url.includes('/cdn-cgi/rum')) errors.push(m.text());
    });
    await page.goto('./#/?qa=1');
    await expect(page.getByTestId('lesson-card').first()).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(300);
    const before = await page.evaluate(() => window.scrollY);
    expect(before).toBeGreaterThan(0);
    await page.locator('[data-testid=lesson-card][data-lesson=bpmf-10]').click();
    await expect(page.getByTestId('station').first()).toBeVisible();
    await page.getByRole('button', { name: '回首頁' }).click();
    await expect(page.getByTestId('lesson-card').first()).toBeVisible();
    await page.waitForTimeout(300);
    const after = await page.evaluate(() => ({
      scrollY: window.scrollY,
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
    }));
    expect(after.scrollY).toBe(before);
    expect(after.overflowX).toBe(0);
    expect(errors).toEqual([]);
  });
}
