import { expect, test } from '@playwright/test';
import { unlockStoriesForTest } from './story-progress-fixture';

for (const [width, height] of [[360, 640], [360, 780], [412, 730], [390, 844], [1024, 768]]) {
  test(`故事書：兩側可翻頁，保留最後一頁操作 ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await unlockStoriesForTest(page, 'k1-01');
    await page.goto('./#/lesson/k1-01/story');
    const story = page.getByTestId('story-page');
    const prev = story.getByRole('button', { name: '上一頁' });
    const next = story.getByRole('button', { name: '下一頁' });
    const sprite = page.locator('img.r3-story-sleeping');
    await expect(sprite).toBeVisible();
    await expect.poll(() => sprite.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(prev).toBeDisabled();
    const aligns = await story.evaluate(book => {
      const get = (selector: string) => book.querySelector(selector)!.getBoundingClientRect();
      const left = get('.r3-story-prev');
      const right = get('.r3-story-next');
      const page = book.getBoundingClientRect();
      // 手機字在插圖下面：鈕對齊插圖，字多列時才不會壓到字；平板、電腦對齊書的中間
      const row = innerWidth <= 640 ? get('.story-pic img') : page;
      const y = row.y + row.height / 2;
      return [left, right].every(r => r.width >= 56 && r.height >= 56 && r.left >= 0 && r.right <= innerWidth && r.top <= y && r.bottom >= y)
        && left.right < page.x + page.width / 3
        && right.left > page.x + page.width * 2 / 3;
    });
    expect(aligns).toBe(true);
    // 翻頁標籤與畫面邊緣至少 6px（手機上一頁標籤曾被左緣切掉）
    const labelEdges = await story.evaluate(book => {
      const prev = book.querySelector('.r3-story-prev .r4-story-turn-label')!.getBoundingClientRect();
      const next = book.querySelector('.r3-story-next .r4-story-turn-label')!.getBoundingClientRect();
      return { prevLeft: prev.left, nextRightGap: innerWidth - next.right };
    });
    expect(labelEdges.prevLeft).toBeGreaterThanOrEqual(6);
    expect(labelEdges.nextRightGap).toBeGreaterThanOrEqual(6);
    // The title is still exposed as a heading, but transparent and click-through.
    const heading = page.getByRole('heading', { name: '《拍拍手》' });
    await expect(heading).toHaveCount(1);
    await expect(heading).toHaveCSS('opacity', '0');
    await expect(heading).toHaveCSS('pointer-events', 'none');
    await next.click();
    await expect(story).toHaveAttribute('data-page', '1');
    await prev.click();
    await expect(story).toHaveAttribute('data-page', '0');
    for (let i = 0; i < 4; i++) await next.click();
    await expect(next).toHaveCount(0);
    await expect(page.getByTestId('btn-course-complete')).toBeInViewport({ ratio: 1, timeout: 60000 });
    await expect(page.getByTestId('btn-back-map')).toBeInViewport({ ratio: 1 });
    await page.getByTestId('btn-course-complete').click();
    await page.getByRole('button', { name: '回故事書' }).click();
    await expect(story).toHaveAttribute('data-page', '4');
  });
}
