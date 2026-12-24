import { expect, test } from '@playwright/test';

// Board #218 (muse-5 E2E on BUILD 1dc9e94dd): two 360px clipping spots.
// A. Parent page longest lesson title overflowed its card
//    (scrollWidth 272 > clientWidth 252), clipping the closing 〉.
// B. Story page-turn labels stuck out 6px past the book card edges.
test.use({ viewport: { width: 360, height: 640 } });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    localStorage.setItem('chinesewords-settings', JSON.stringify({ version: 1, voice: false }));
  });
});

test('家長頁 360：全部課名不裁切（scrollWidth <= clientWidth）', async ({ page }) => {
  await page.goto('./#/parent');
  await expect(page.getByTestId('parent-group-toggle').first()).toBeVisible();
  for (const g of await page.getByTestId('parent-group-toggle').all()) await g.click();
  await expect(page.locator('.parent-lesson-title').first()).toBeVisible();
  const result = await page.evaluate(() => {
    const titles = [...document.querySelectorAll('.parent-lesson-title')];
    const target = titles.find(t => t.textContent?.includes('讀書報告'));
    return {
      count: titles.length,
      clipped: titles.filter(t => t.scrollWidth > t.clientWidth).length,
      target: target ? { cw: target.clientWidth, sw: target.scrollWidth } : null,
      overflowX: document.documentElement.scrollWidth - innerWidth,
    };
  });
  expect(result.count).toBeGreaterThan(0);
  expect(result.target).not.toBeNull();
  expect(result.target!.sw).toBeLessThanOrEqual(result.target!.cw);
  expect(result.clipped).toBe(0);
  expect(result.overflowX).toBeLessThanOrEqual(0);
});

test('故事頁 360：上一頁/下一頁標籤完整在書頁卡內', async ({ page }) => {
  await page.goto('./?qa=1#/lesson/nani-g5-a-l01/story');
  await expect(page.locator('.r4-story-turn-label')).toHaveCount(2);
  const result = await page.evaluate(() => {
    const body = document.querySelector('.story-body')!.getBoundingClientRect();
    const labels = [...document.querySelectorAll('.r4-story-turn-label')].map(l => {
      const r = l.getBoundingClientRect();
      return { text: l.textContent, left: r.left, right: r.right };
    });
    return { bodyLeft: body.left, bodyRight: body.right, labels,
      overflowX: document.documentElement.scrollWidth - innerWidth };
  });
  for (const label of result.labels) {
    expect(label.left).toBeGreaterThanOrEqual(result.bodyLeft + 6);
    expect(label.right).toBeLessThanOrEqual(result.bodyRight - 6);
  }
  expect(result.overflowX).toBeLessThanOrEqual(0);
});
