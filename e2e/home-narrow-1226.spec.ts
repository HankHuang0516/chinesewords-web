import { expect, test, type Page } from '@playwright/test';

// 2026-12-26 巡檢：側邊滑桿壓到右排課卡和「繼續學習」、320 寬總複習的字被播放鈕蓋住、
// 手機系統字放大 135% 時課卡底部的「0/10」和播放鈕被切掉。
const open = async (page: Page, hash: string) => {
  await page.addInitScript(() => {
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    localStorage.setItem('chinesewords-settings', JSON.stringify({ version: 1, voice: false }));
  });
  await page.goto(`./#${hash}`);
  await page.evaluate(() => document.fonts.ready);
};
const bar = (page: Page) => page.locator('.overlay-scrollbar').evaluate((el) => el.getBoundingClientRect().left);

for (const [width, height] of [[320, 640], [390, 844], [820, 1180], [1280, 800]]) {
  test(`${width} 寬：側邊滑桿不壓到課卡、總複習的字不被播放鈕蓋住`, async ({ page }, info) => {
    test.skip(info.project.name === 'webkit-ipad', '版面規則兩種引擎相同，Chromium 量就好');
    await page.setViewportSize({ width, height });
    await open(page, '/');
    await expect(page.getByTestId('lesson-card').first()).toBeVisible();
    const left = await bar(page);
    const right = await page.locator('.lesson-card, .exam-banner').evaluateAll((els) => Math.max(...els.map((el) => el.getBoundingClientRect().right)));
    expect(left - right, '課卡右邊到滑桿').toBeGreaterThanOrEqual(4);
    const gaps = await page.locator('.exam-banner').evaluateAll((els) => els.map((el) => {
      const range = document.createRange(); range.selectNodeContents(el);
      const play = getComputedStyle(el, '::after');
      const box = el.getBoundingClientRect();
      const edge = box.right - parseFloat(getComputedStyle(el).borderRightWidth) - parseFloat(play.right) - parseFloat(play.width);
      return edge - Math.max(...[...range.getClientRects()].map((r) => r.right));
    }));
    expect(gaps.length).toBeGreaterThan(0);
    expect(Math.min(...gaps), '字到播放鈕').toBeGreaterThanOrEqual(0);
  });
}

for (const [width, height] of [[320, 640], [390, 844], [820, 1180]]) {
  test(`${width} 寬：地圖的「繼續學習」不被側邊滑桿壓到`, async ({ page }, info) => {
    test.skip(info.project.name === 'webkit-ipad', '版面規則兩種引擎相同，Chromium 量就好');
    await page.setViewportSize({ width, height });
    await open(page, '/lesson/k1-05');
    const next = page.locator('.clay-map-next');
    await expect(next).toBeVisible();
    expect(width - 13 - await next.evaluate((el) => el.getBoundingClientRect().right)).toBeGreaterThanOrEqual(4);
  });
}

test('390 寬、系統字放大 135%：課卡跟著長高，最下面的進度和播放鈕都在卡片裡', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', '字級放大只有手機瀏覽器會套用');
  await open(page, '/');
  await expect(page.getByTestId('lesson-card').first()).toBeVisible();
  const size = () => page.locator('.lesson-title').first().evaluate((el) => {
    const range = document.createRange(); range.selectNodeContents(el);
    return range.getBoundingClientRect().height;
  });
  const before = await size();
  await page.addStyleTag({ content: 'html, body { -webkit-text-size-adjust: 135% !important; text-size-adjust: 135% !important; }' });
  await expect.poll(size, { message: '字真的有變大' }).toBeGreaterThan(before * 1.2);
  const cut = await page.getByTestId('lesson-card').evaluateAll((cards) => cards.flatMap((card) => {
    const box = card.getBoundingClientRect();
    const low = Math.max(...[...card.querySelectorAll('.lesson-count, .lesson-stars, .lesson-play')].filter((el) => el.getClientRects().length).map((el) => el.getBoundingClientRect().bottom));
    return low > box.bottom - 6 ? [`${card.getAttribute('data-lesson')} 超出 ${Math.round(low - box.bottom)}`] : [];
  }));
  expect(cut).toEqual([]);
});

for (const [width, size] of [[320, 100], [390, 100], [390, 135]]) {
  test(`地圖 ${width} 寬、字 ${size}%：夥伴的話不被「往下還有故事書」蓋住`, async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', '字級放大只有手機瀏覽器會套用');
    await page.setViewportSize({ width, height: 844 });
    await open(page, '/lesson/k1-05');
    await expect(page.locator('.companion-bubble-text')).toBeVisible();
    await page.addStyleTag({ content: `html, body { -webkit-text-size-adjust: ${size}% !important; text-size-adjust: ${size}% !important; }` });
    await expect.poll(async () => page.evaluate(() => document.querySelector('.map-scroll-cue')!.getBoundingClientRect().top
      - document.querySelector('.map-companions .companion-bubble')!.getBoundingClientRect().bottom)).toBeGreaterThanOrEqual(0);
    const room = await page.locator('.map-scroll-cue').evaluate((el) => {
      const range = document.createRange(); range.selectNodeContents(el);
      const [text, box] = [range.getBoundingClientRect(), el.getBoundingClientRect()];
      return Math.min(text.left - box.left, box.right - text.right);
    });
    expect(room, '字離按鈕邊').toBeGreaterThanOrEqual(8);
  });
}
