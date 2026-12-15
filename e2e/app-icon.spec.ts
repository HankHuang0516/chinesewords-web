import { expect, test } from '@playwright/test';

test('正式圖示及 manifest 可由網站子路徑載入', async ({ page, request }) => {
  await page.goto('./');
  await expect(page).toHaveTitle('國小認字寫字');
  const sizeByLink = [
    ['link[rel="icon"][sizes="32x32"]', 32],
    ['link[rel="icon"][sizes="48x48"]', 48],
    ['link[rel="apple-touch-icon"]', 180],
  ] as const;

  async function checkPng(url: string, size: number) {
    expect(new URL(url).pathname).toMatch(/^\/AiHankApps\/chinesewords\/icons\//);
    const response = await request.get(url);
    expect(response.ok()).toBe(true);
    expect(response.headers()['content-type']).toContain('image/png');
    const png = await response.body();
    expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size, size]);
  }

  await expect(page.locator('link[rel="icon"]')).toHaveCount(2);
  for (const [selector, size] of sizeByLink) {
    const href = await page.locator(selector).evaluate(el => (el as HTMLLinkElement).href);
    await checkPng(href, size);
  }
  const manifestUrl = await page.locator('link[rel="manifest"]').evaluate(el => (el as HTMLLinkElement).href);
  const response = await request.get(manifestUrl);
  expect(response.ok()).toBe(true);
  const manifest = await response.json();
  expect([manifest.name, manifest.short_name]).toEqual(['國小認字寫字', '國小認字寫字']);
  expect(manifest.icons.map((icon: { sizes: string; purpose?: string }) => [icon.sizes, icon.purpose ?? 'any']))
    .toEqual([['192x192', 'any'], ['512x512', 'any'], ['512x512', 'maskable']]);
  for (const icon of manifest.icons) {
    await checkPng(new URL(icon.src, manifestUrl).href, parseInt(icon.sizes, 10));
  }
});
