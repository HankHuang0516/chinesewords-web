import { expect, test } from '@playwright/test';

// 12/25：同一張字卡的兩個拼詞，有 69 張其中一個念別的音（字卡 ㄅㄟ、「背後」ㄅㄟˋ）。
// 拼詞關平常不顯示注音，孩子會以為是同一個音；拼好後寫出來，跟字卡一樣的詞不寫。
for (const [width, height] of [[360, 640], [1280, 800]]) {
  test(`${width}：背後的背寫出 ㄅㄟˋ，背書包不寫`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => localStorage.setItem('chinesewords-voice-note-seen', '1'));
    await page.goto(`./#/lesson/hanlin-g1-b-l07/char/${encodeURIComponent('背')}/word`);
    const fill = async (word: string) => {
      await expect(page.getByTestId('slot')).toHaveCount(word.length);
      for (const [i, char] of [...word].entries()) {
        await page.locator(`[data-testid="tile"][data-char="${char}"]`).first().click();
        await page.locator(`[data-testid="slot"][data-index="${i}"]`).click();
      }
    };
    await expect(page.locator('.r3-word-stage')).toHaveClass(/zhuyin-hidden/);
    const note = page.getByTestId('word-reading');
    await fill('背書包');
    await expect(page.getByTestId('btn-next')).toBeEnabled();
    await expect(note).toHaveCount(0);
    await page.getByTestId('btn-next').click();
    await expect(page.locator('.r3-word-stage')).toHaveClass(/zhuyin-hidden/);
    await fill('背後');
    await expect(note).toHaveText('「背」這裡念 ㄅㄟˋ');
    await expect(page.locator('.r3-word-stage')).toHaveClass(/zhuyin-revealed/);
    const gap = await note.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const [text, plate] = [range.getBoundingClientRect(), el.closest('.r4-word-heading')!.getBoundingClientRect()];
      return Math.min(text.left - plate.left, plate.right - text.right);
    });
    expect(gap).toBeGreaterThanOrEqual(6);
  });
}

test('「個」的字卡念 ㄍㄜˋ，一個、這個拼好都寫出 ˙ㄍㄜ', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.addInitScript(() => localStorage.setItem('chinesewords-voice-note-seen', '1'));
  await page.goto(`./#/lesson/k1-02/char/${encodeURIComponent('個')}/word`);
  for (const word of ['一個', '這個']) {
    await expect(page.locator(`[data-testid="slot"][data-expected="${word[0]}"]`)).toBeVisible();
    for (const [i, char] of [...word].entries()) {
      await page.locator(`[data-testid="tile"][data-char="${char}"]`).first().click();
      await page.locator(`[data-testid="slot"][data-index="${i}"]`).click();
    }
    await expect(page.getByTestId('word-reading')).toHaveText('「個」這裡念 ˙ㄍㄜ');
    if (word === '一個') await page.getByTestId('btn-next').click();
  }
});
