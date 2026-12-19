import { expect, test, type Page } from '@playwright/test';

async function completeSentence(page: Page, answer: string) {
  for (const [index, char] of Array.from(answer).entries()) {
    await page.locator(`[data-testid="tile"][data-char="${char}"]`).first().click();
    const slot = page.getByTestId('slot').nth(index);
    await slot.click();
    if (index + 1 < answer.length) await expect(slot).toHaveAttribute('data-filled', 'true');
  }
  const next = page.getByTestId('btn-next');
  await expect(next).toBeEnabled();
  await next.click();
}

for (const row of [
  { char: '玩', warmup: '我和你玩秋千', answer: '秋千好好玩' },
  { char: '友', answer: '你是我的好朋友' },
]) {
  test(`《秋千》「${row.answer}」的提示不遮空格，能拼完回地圖`, async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() => {
      localStorage.setItem('chinesewords-voice-note-seen', '1');
      localStorage.setItem('chinesewords-settings', JSON.stringify({ version: 1, voice: false }));
    });
    await page.goto('./#/lesson/k1-03/char/' + encodeURIComponent(row.char) + '/sentence');
    if (row.warmup) {
      await page.getByTestId('btn-scatter').click();
      await completeSentence(page, row.warmup);
    }
    await page.getByTestId('btn-scatter').click();
    const hint = page.locator('.flow-sentence .build-prompt');
    await expect(hint).toHaveText('把字卡拖回格子裡');
    await expect(hint).toBeInViewport({ ratio: 1 });
    const slots = page.getByTestId('slot');
    await expect(slots).toHaveCount(row.answer.length);
    await expect(slots.first()).toBeVisible();
    const hintRect = (await hint.boundingBox())!;
    const slotsRect = await slots.evaluateAll(elements => elements.map(slot => {
      const { top, left, width, height } = slot.getBoundingClientRect();
      return { top, hit: slot.contains(document.elementFromPoint(left + width / 2, top + height / 2)) };
    }));
    const space = Math.min(...slotsRect.map(slot => slot.top)) - (hintRect.y + hintRect.height);
    console.log(`${info.project.name} ${row.answer}: ${space.toFixed(2)}px；空格中心命中 ${slotsRect.filter(slot => slot.hit).length}/${slotsRect.length}`);
    if (process.env.QA_SHOTS) await page.screenshot({ path: `${process.env.QA_SHOTS}/${row.answer.length}-${info.project.name}.jpg`, type: 'jpeg', quality: 78 });
    expect(space, '提示與第一排空格至少相隔 6px').toBeGreaterThanOrEqual(6);
    expect(slotsRect.every(slot => slot.hit), '所有空格中心可直接點擊').toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), '頁面不橫向溢出').toBeLessThanOrEqual(0);
    await completeSentence(page, row.answer);
    await expect(page.getByTestId('station').first()).toBeVisible();
  });
}
