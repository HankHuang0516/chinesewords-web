import { expect, test } from '@playwright/test';

// 12/25：筆順頁標題在手機上碰到返回鈕、右上兩顆鈕，矮的手機還蓋住寫字格最上面一截（第一筆看不清楚）。
// 按「寫字」放大後：同樣不碰標題，第一筆的提示看得到、在寫字格裡面
for (const [width, height] of [[360, 640], [360, 800], [390, 844], [412, 730]]) {
  test(`放大寫字 ${width}×${height}：標題不蓋寫字格，「跟著手指」整句看得到`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => localStorage.setItem('chinesewords-voice-note-seen', '1'));
    await page.goto(`./#/lesson/k1-02/char/${encodeURIComponent('的')}/stroke`);
    await page.getByTestId('btn-rewrite').click();
    // 12/26：提示改寫在字框下面，不蓋住要描的字、不出畫面
    const caption = page.locator('.stroke-hint');
    await expect(caption).toContainText('跟著手指，寫第一筆');
    const gap = await page.evaluate(() => {
      const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      const [title, writer, cap] = [box('.flow-stroke .map-title'), box('[data-testid="writer-box"]'), box('.stroke-hint')];
      return { titleToWriter: writer.top - title.bottom, below: cap.top - writer.bottom, side: Math.min(cap.left, innerWidth - cap.right), bottom: innerHeight - cap.bottom };
    });
    expect(gap.titleToWriter).toBeGreaterThanOrEqual(0);
    expect(gap.below).toBeGreaterThanOrEqual(0);
    expect(gap.side).toBeGreaterThanOrEqual(8);
    expect(gap.bottom).toBeGreaterThanOrEqual(0);
  });
}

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
