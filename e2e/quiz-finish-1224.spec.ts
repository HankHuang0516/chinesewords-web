import { expect, test } from '@playwright/test';
import { unlockQuizzesForTest } from './story-progress-fixture';

for (const [width, height] of [[360, 640], [360, 800], [390, 844], [768, 1024], [1280, 800]]) {
  test(`小測驗完成頁 ${width}×${height}：愛心在牌子裡、木牌沒有白底、小朋友不蓋按鈕`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await unlockQuizzesForTest(page, 'k1-01');
    await page.goto('./#/lesson/k1-01/quiz/0');
    for (let i = 0; i < 5; i++) {
      const slot = page.getByTestId('slot');
      const answer = await slot.getAttribute('data-expected');
      await page.locator(`[data-testid="tile"][data-char="${answer}"]`).click();
      await slot.click();
      await page.getByTestId('btn-next').click();
    }
    await expect(page.getByTestId('quiz-finished')).toBeVisible();
    await page.waitForTimeout(500);
    const report = await page.evaluate(() => {
      const box = (el: Element) => el.getBoundingClientRect();
      const plate = box(document.querySelector('.quiz-finished-hearts')!);
      const hearts = [...document.querySelectorAll('.quiz-finished-hearts .heart img')].map(box);
      const title = getComputedStyle(document.querySelector('.quiz-finished .big-message')!);
      const kids = box(document.querySelector('.quiz-result-mascot .r1-result-kids')!);
      const hits = (a: DOMRect, b: DOMRect) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
      return {
        hearts: hearts.length,
        out: hearts.filter((r) => r.top < plate.top + 2 || r.bottom > plate.bottom - 2 || r.left < plate.left + 6 || r.right > plate.right - 6).length,
        size: Math.min(...hearts.map((r) => r.width)) >= 24,
        titleBackground: title.backgroundColor,
        titleImages: title.backgroundImage.split('url(').length - 1,
        kidsOnButton: [...document.querySelectorAll('.quiz-result-controls button')].some((b) => hits(kids, box(b))),
      };
    });
    expect(report).toEqual({ hearts: 5, out: 0, size: true, titleBackground: 'rgba(0, 0, 0, 0)', titleImages: 1, kidsOnButton: false });
  });
}

test('小測驗標題：字離牌子兩邊至少 6px', async ({ page }) => {
  await unlockQuizzesForTest(page, 'k1-01');
  for (const [width, height] of [[320, 568], [360, 640], [390, 844], [412, 730]]) {
    await page.setViewportSize({ width, height });
    await page.goto('./#/lesson/k1-01/quiz/0');
    const title = page.locator('.quiz-screen .map-title');
    await expect(title).toBeVisible();
    const gap = await title.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const [text, plate] = [range.getBoundingClientRect(), el.getBoundingClientRect()];
      return Math.min(text.left - plate.left, plate.right - text.right);
    });
    expect(gap, `${width}`).toBeGreaterThanOrEqual(6);
  }
});
