import { expect, test } from '@playwright/test';

// 12/25：筆順頁標題在手機上碰到返回鈕、右上兩顆鈕，矮的手機還蓋住寫字格最上面一截（第一筆看不清楚）。
for (const [width, height] of [[320, 568], [360, 640], [360, 800], [390, 844], [768, 1024], [1024, 768], [1280, 800]]) {
  test(`筆順頁 ${width}×${height}：標題不疊到按鈕、不蓋住寫字格`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => localStorage.setItem('chinesewords-voice-note-seen', '1'));
    // 「的」有「另一個讀音」，是東西最多的一種
    await page.goto(`./#/lesson/k1-02/char/${encodeURIComponent('的')}/stroke`);
    await expect(page.getByTestId('writer-box')).toBeVisible();
    await expect(page.getByTestId('btn-next')).toBeVisible();
    const seen = await page.evaluate(() => {
      const box = (el: Element) => el.getBoundingClientRect();
      const over = (a: DOMRect, b: DOMRect) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
      const title = document.querySelector('.flow-stroke .map-title')!;
      const range = document.createRange();
      range.selectNodeContents(title);
      const [plate, text] = [box(title), range.getBoundingClientRect()];
      const buttons = [...document.querySelectorAll('.flow-stroke button')].filter((el) => box(el).width > 0);
      return {
        covered: [...buttons, document.querySelector('[data-testid="writer-box"]')!].filter((el) => over(plate, box(el))).map((el) => el.getAttribute('aria-label') ?? el.textContent),
        inset: Math.min(text.left - plate.left, plate.right - text.right, text.top - plate.top, plate.bottom - text.bottom),
        buttonsTouching: buttons.flatMap((a, i) => buttons.slice(i + 1).filter((b) => over(box(a), box(b))).map((b) => `${a.textContent}／${b.textContent}`)),
        scroll: document.documentElement.scrollHeight - innerHeight,
      };
    });
    expect(seen.covered).toEqual([]);
    expect(seen.buttonsTouching).toEqual([]);
    expect(seen.inset).toBeGreaterThanOrEqual(6);
    if (width === 360) expect(seen.scroll, '矮的手機也要一個畫面放完').toBeLessThanOrEqual(0);
  });
}
