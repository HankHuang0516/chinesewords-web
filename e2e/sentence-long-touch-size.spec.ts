import { expect, test } from '@playwright/test';

// Board #218: 11+ slot sentences had no shrink/wrap rule and overflowed
// both edges in one nowrap row, so they could not be completed.
const cases = [
  { lesson: 'nani-g5-a-l01', char: '痕', answer: '牆上留著一道淺淺的水痕' },
  { lesson: 'nani-g5-a-l01', char: '賠', answer: '他弄壞了同學的傘決定賠一把新的' },
];

for (const { lesson, char, answer } of cases) {
  test(`南一5 ${answer.length}字拼句：全格可見可點，能拼完啟用下一步`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() => {
      localStorage.setItem('chinesewords-voice-note-seen', '1');
      localStorage.setItem('chinesewords-settings', JSON.stringify({ version: 1, voice: false }));
    });
    await page.goto(`./#/lesson/${lesson}/char/${encodeURIComponent(char)}/sentence`);
    await page.getByTestId('btn-scatter').click();
    const slots = page.getByTestId('slot');
    const tiles = page.getByTestId('tile');
    await expect(slots).toHaveCount(answer.length);
    await expect(tiles).toHaveCount(answer.length);

    const readSizes = (elements: Element[]) => elements.map(element => {
      const target = element as HTMLElement;
      const { left, right, top, bottom, x, y, width, height } = target.getBoundingClientRect();
      return { width: target.offsetWidth, height: target.offsetHeight, left, right, top, bottom,
        hit: target.contains(document.elementFromPoint(x + width / 2, y + height / 2)) };
    });
    const slotSizes = await slots.evaluateAll(readSizes);
    const tileSizes = await tiles.evaluateAll(readSizes);
    const { width, height, overflow } = await page.evaluate(() => ({
      width: innerWidth, height: innerHeight, overflow: document.documentElement.scrollWidth - innerWidth,
    }));
    for (const box of [...slotSizes, ...tileSizes]) {
      expect(box.hit).toBe(true);
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(width);
      expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.bottom).toBeLessThanOrEqual(height);
    }
    expect(overflow).toBeLessThanOrEqual(0);
    if (width <= 760) {
      const art = page.locator('.flow-sentence img.practice-lesson-art');
      await expect(art).toBeVisible();
      const titleClearance = await art.evaluate(async (image: HTMLImageElement) => {
        await image.decode();
        const title = image.closest('.flow-sentence')!.querySelector('.map-title')!;
        const range = document.createRange();
        range.selectNodeContents(title);
        return image.getBoundingClientRect().top - range.getBoundingClientRect().bottom;
      });
      expect(titleClearance, '插畫與標題字之間至少留 6px').toBeGreaterThanOrEqual(6);
    }
    const hint = await page.locator('.flow-sentence .build-prompt').boundingBox();
    expect(hint).not.toBeNull();
    expect(Math.min(...slotSizes.map(slot => slot.top)) - (hint!.y + hint!.height)).toBeGreaterThanOrEqual(6);

    for (const [index, answerChar] of Array.from(answer).entries()) {
      await page.locator(`[data-testid="tile"][data-char="${answerChar}"]`).first().click();
      await slots.nth(index).click();
    }
    await expect(page.getByTestId('btn-next')).toBeEnabled();
  });
}
