import { expect, test } from '@playwright/test';

test('黏土首頁的首學期課卡可讀，保留進課與回首頁', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('chinesewords-voice-note-seen','1'));
  await page.goto('./#/');
  const home = page.locator('.home');
  const cards = home.locator('.term-section').first().getByTestId('lesson-card');
  await expect(cards).toHaveCount(7);
  for (const card of await cards.all()) {
    const image = card.locator('img[data-art-id$="/cover"]');
    await expect.poll(() => image.evaluate((img) => img instanceof HTMLImageElement && img.naturalWidth > 0)).toBe(true);
  }
  const viewport = page.viewportSize()!;
  for (const control of await home.locator('.grade-card,.topbar-actions button').all()) {
    const box = await control.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(56);
    expect(box!.height).toBeGreaterThanOrEqual(56);
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
  }
  const firstLesson = home.locator('[data-lesson="k1-01"]');
  await expect(firstLesson).toContainText('拍拍手');
  await expect(firstLesson).toContainText('拍 手 左 右');
  await expect(firstLesson.locator('.lesson-title')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
  await firstLesson.click();
  await expect(page.getByTestId('station').first()).toBeVisible();
  await page.getByRole('button',{name:'回首頁'}).click();
  await expect(firstLesson).toBeVisible();
});
