import { expect, test } from '@playwright/test';

test('設定接入核准背景，不改語音、注音與慣用手操作', async ({ page }, info) => {
  await page.goto('./#/settings');
  const bg = page.getByTestId('screen-bg');
  await expect(bg).toHaveAttribute('data-bg-id', `bg/settings-${info.project.name === 'mobile' ? 'phone' : 'tablet'}`);
  for (const img of [bg.locator('img'), page.locator('h1 img')]) {
    await expect.poll(() => img.evaluate(e => e instanceof HTMLImageElement && e.naturalWidth > 0)).toBe(true);
  }
  for (const img of [
    page.locator('img[data-art-id="ui/stage-skins/settings-panel"]'),
    page.locator('img[data-art-id="ui/stage-skins/settings-girl"]'),
    page.locator('img[data-art-id="ui/stage-skins/settings-toggle-on"]').first(),
  ]) {
    await expect.poll(() => img.evaluate(e => e instanceof HTMLImageElement && e.naturalWidth > 0)).toBe(true);
  }
  const panel = (await page.locator('.clay-settings-panel').boundingBox())!;
  for (const row of await page.locator('.setting-row > *, .settings-list > .voice-note').all()) {
    const b = (await row.boundingBox())!;
    expect(b.x - panel.x).toBeGreaterThanOrEqual(panel.width * .075);
    expect(panel.x + panel.width - b.x - b.width).toBeGreaterThanOrEqual(panel.width * .075);
    expect(b.y - panel.y).toBeGreaterThanOrEqual(panel.height * .12);
    expect(panel.y + panel.height - b.y - b.height).toBeGreaterThanOrEqual(panel.height * .12);
  }
  if (process.env.CLAY_SETTINGS_CAPTURE && info.project.name !== 'webkit-ipad') {
    await page.screenshot({ path: `${process.env.CLAY_SETTINGS_CAPTURE}/settings-${info.project.name}.png`, fullPage:true });
  }
  const toggle = page.getByTestId('setting-zhuyin');
  const prev = await toggle.getAttribute('aria-pressed');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', prev === 'true' ? 'false' : 'true');
  await page.getByTestId('setting-speed-fast').click();
  await expect(page.getByTestId('setting-speed-fast')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('setting-hand-left').click();
  await expect(page.getByTestId('setting-hand-left')).toHaveAttribute('aria-pressed', 'true');
  const buttons = page.locator('.settings-screen button');
  for (const button of await buttons.all()) {
    const b = await button.boundingBox();
    expect(b).not.toBeNull();
    expect(Math.min(b!.width, b!.height)).toBeGreaterThanOrEqual(56);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  await page.reload();
  await expect(page.getByTestId('setting-hand-left')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '回首頁' }).click();
  await expect(page.getByTestId('btn-settings')).toBeVisible();
});
