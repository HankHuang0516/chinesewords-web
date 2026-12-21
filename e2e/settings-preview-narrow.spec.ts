import { expect, test } from '@playwright/test';

for (const width of [320, 360]) {
  test(`設定「念一次」保持可按且沒有橫向捲動（${width}px）`, async ({ page }) => {
    await page.setViewportSize({ width, height: 568 });
    await page.goto('./#/');
    await page.getByTestId('btn-settings').tap();
    await expect(page.getByRole('heading', { name: '設定' })).toBeVisible();
    const preview = page.getByRole('button', { name: '念一次' });
    await expect(preview).toBeVisible();
    await page.evaluate(() => document.fonts.ready);

    const layout = await preview.evaluate(button => {
      const root = document.documentElement;
      const { left, right, width, height } = button.getBoundingClientRect();
      const { scrollWidth, clientWidth } = root;
      const y = window.scrollY;
      window.scrollTo(100, y);
      const scrollX = window.scrollX;
      window.scrollTo(0, y);
      return { scrollWidth, clientWidth, left, right, width, height, scrollX };
    });
    expect(layout.clientWidth).toBe(width);
    expect(layout.scrollWidth).toBe(width);
    expect(layout.scrollX).toBe(0);
    expect(layout.left).toBeGreaterThanOrEqual(0);
    expect(layout.right).toBeLessThanOrEqual(width);
    expect(layout.width).toBeGreaterThanOrEqual(56);
    expect(layout.height).toBeGreaterThanOrEqual(56);
    if (width === 360) expect(layout.width).toBe(280);

    const voice = page.getByTestId('setting-voice');
    await expect(voice).toHaveAttribute('aria-pressed', 'true');
    await voice.tap();
    await expect(voice).toHaveAttribute('aria-pressed', 'false');
    await preview.tap();
    await expect(page.getByText('語音已關閉，打開「語音」就能試聽。')).toBeVisible();
  });
}
