import { expect, test } from '@playwright/test';

const lesson = 'nani-g6-b-l09';

for (const [width, height] of [[320, 640], [360, 640], [390, 700], [412, 730], [768, 1024], [1024, 768]]) {
  test(`${width}px：首頁長課名完整單行顯示，課卡可進出`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => {
      localStorage.setItem('chinesewords-voice-note-seen', '1');
      localStorage.setItem('chinesewords-version', 'n');
      localStorage.setItem('chinesewords-settings', JSON.stringify({version: 1, voice: false}));
    });
    await page.goto('./#/');
    const card = page.locator(`[data-lesson="${lesson}"]`);
    const title = card.locator('.lesson-title');
    await expect(title).toHaveText('每一個孩子都有一條自己的小路');
    await card.scrollIntoViewIfNeeded();
    await page.evaluate(() => document.fonts.ready);
    const room = await title.evaluate(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const ink = range.getBoundingClientRect();
      let left = 0;
      let right = document.documentElement.clientWidth;
      for (let ancestor = el.parentElement; ancestor; ancestor = ancestor.parentElement) {
        if (/hidden|clip|auto|scroll/.test(getComputedStyle(ancestor).overflowX)) {
          const frame = ancestor.getBoundingClientRect();
          left = Math.max(left, frame.left);
          right = Math.min(right, frame.right);
        }
      }
      return { lines: range.getClientRects().length, left: ink.left - left, right: right - ink.right };
    });
    console.log(info.project.name, width, room);
    if (process.env.QA_SHOTS) await page.screenshot({
      path: `${process.env.QA_SHOTS}/home-long-${info.project.name}-${width}.png`, animations: 'disabled',
    });
    expect(room.lines).toBe(1);
    expect(Math.min(room.left, room.right), '課名兩側至少留 6px，最後一字不可裁切').toBeGreaterThanOrEqual(6);
    await expect(card.locator('.lesson-no')).toHaveText('第 9 課');
    await expect(card.getByTestId('card-star-count')).toHaveText('0 顆星');
    const earlier = card.locator('..').getByTestId('lesson-card');
    const bounds = await earlier.evaluateAll(cards => cards.slice(0, 2).map(el => {
      const rect = el.getBoundingClientRect();
      return { top: rect.top, width: rect.width };
    }));
    expect(bounds[0].top).toBe(bounds[1].top);
    expect(bounds[0].width).toBeCloseTo(bounds[1].width, 0);
    await card.tap();
    await expect(page).toHaveURL(new RegExp(`#/lesson/${lesson}$`));
    await page.getByRole('button', {name: '回首頁', exact: true}).click();
    await expect(page).toHaveURL(/#\/$/);
    await expect(card).toBeInViewport();
  });
}
