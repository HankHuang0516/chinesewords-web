import { expect, test } from '@playwright/test';

for (const [width, height, lesson] of [
  [320, 568, 'k1-01'],
  [360, 640, 'k1-01'],
  [390, 844, 'k1-06'],
] as const) {
  test(`${width}×${height} ${lesson} 的繼續學習不捲動就能點`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('./#/');
    const card = page.getByTestId('lesson-card').and(page.locator(`[data-lesson="${lesson}"]`));
    await card.click();
    await expect(page).toHaveURL(new RegExp(`#/lesson/${lesson}$`));
    const resume = page.getByRole('button', { name: '繼續這一課' });
    await expect(resume).toBeVisible();
    await resume.locator('img').evaluate((image: HTMLImageElement) => image.decode());
    await page.evaluate(() => document.fonts.ready);
    const layout = await resume.evaluate(button => {
      const rect = button.getBoundingClientRect();
      const intersects = (a: DOMRect, b: DOMRect) =>
        Math.min(a.right, b.right) - Math.max(a.left, b.left) > .5
        && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > .5;
      const other = button.closest('main')!.querySelectorAll('.topbar > .round-btn, .map-title, .station, .clay-map-stars');
      const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
      const label = button.querySelector('span:last-child')!.getBoundingClientRect();
      return {
        x, y, top: rect.top, bottomGap: innerHeight - rect.bottom, width: rect.width, height: rect.height, scrollY,
        overlaps: [...other].filter(el => intersects(el.getBoundingClientRect(), rect)).map(el => el.className),
        containsLabel: label.top >= rect.top && label.bottom <= rect.bottom + .5,
        hit: button.contains(document.elementFromPoint(x, y)),
      };
    });
    expect(layout.scrollY).toBe(0);
    expect(layout.top).toBeGreaterThanOrEqual(0);
    expect(layout.bottomGap).toBeGreaterThanOrEqual(16);
    expect(Math.min(layout.width, layout.height)).toBeGreaterThanOrEqual(56);
    expect(layout.overlaps).toEqual([]);
    expect(layout.containsLabel).toBe(true);
    expect(layout.hit).toBe(true);
    await page.touchscreen.tap(layout.x, layout.y);
    await expect(page).toHaveURL(new RegExp(`#/lesson/${lesson}/char/`));
  });
}
