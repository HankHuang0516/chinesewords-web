import { expect, test } from '@playwright/test';

test('關於頁能載入核准背景、標題牌和來源，回首頁不改流程', async ({ page }, info) => {
  await page.addInitScript(() => localStorage.setItem('chinesewords-voice-note-seen', '1'));
  await page.goto('./#/');
  await page.getByTestId('btn-about').click();
  const screen = page.locator('.clay-about');
  const phone = info.project.name === 'mobile';
  const background = page.getByTestId('screen-bg');
  await expect(background).toHaveAttribute('data-bg-id', `bg/about-${phone ? 'phone' : 'tablet'}`);
  for (const img of [background.locator('img'), screen.locator('.map-title img')]) {
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  }
  await expect(screen.getByRole('heading', { name: '關於', exact: true })).toBeVisible();
  const back = screen.getByRole('button', { name: '回首頁' });
  await expect(back).toBeInViewport({ ratio: 1 });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(screen.locator('.about-box')).toContainText('國小認字寫字');
  const links = screen.getByTestId('about-link');
  await expect(links).toHaveCount(3);
  await expect(screen.locator(".art-placeholder")).toHaveCount(0);
  for (const link of await links.all()) {
    const box = (await link.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(56);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  if (process.env.CLAY_ABOUT_CAPTURE && info.project.name !== 'webkit-ipad') {
    await page.screenshot({ path: `${process.env.CLAY_ABOUT_CAPTURE}/about-${info.project.name}.png`, animations: 'disabled' });
  }
  await links.first().click();
  await expect(page.getByRole('status')).toContainText('長按 2 秒');
  await back.click();
  await expect(page.getByRole('heading', { name: '國小認字寫字' })).toBeVisible();
});
