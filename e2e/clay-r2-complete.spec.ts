import { expect, test } from '@playwright/test';
import { unlockStoriesForTest } from './story-progress-fixture';

for (const [width, height] of [[360, 640], [360, 780], [412, 730], [390, 844], [1024, 768]]) {
  test(`課程完成：黏土角色及操作互不遮擋 ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await unlockStoriesForTest(page, 'k1-01');
    await page.goto('./#/lesson/k1-01/story');
    for (let i = 0; i < 4; i++) await page.getByTestId('btn-next-page').click();
    await page.getByTestId('btn-course-complete').click();

    const complete = page.getByTestId('course-finished');
    const kids = complete.locator('img.r2-complete-kids');
    await expect.poll(() => kids.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    await expect(kids).toBeInViewport({ ratio: 0.99 });
    expect((await kids.boundingBox())?.height).toBeGreaterThan(height * 0.25);
    await expect(complete.getByRole('heading', { name: '這一課完成了！' })).toBeVisible();
    const buttons = complete.getByRole('button');
    await expect(buttons).toHaveCount(3);
    const bounds = await complete.evaluate(root => {
      const boxes = Array.from(root.querySelectorAll('button, h1')).map(el => el.getBoundingClientRect());
      const decoration = root.querySelector('.r2-complete-kids')!.getBoundingClientRect();
      const overlap = (a: DOMRect, b: DOMRect) =>
        Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1 &&
        Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1;
      return boxes.every((b, i) => b.width >= 56 && b.height >= 56 &&
        b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight &&
        !overlap(b, decoration) && boxes.slice(i + 1).every(other => !overlap(b, other)));
    });
    expect(bounds).toBe(true);

    for (const button of await buttons.all()) {
      await expect.poll(() => button.locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    }
    await complete.getByRole('button', { name: '回故事書' }).click();
    await expect(page.getByTestId('story-page')).toHaveAttribute('data-page', '4');
  });
}
