import { expect, test, type Page } from '@playwright/test';

// 看板卡 1556：總複習先描寫畫面要有看得見的「再聽一次」膠囊鈕，
// 按下重播目前字的唸法（與進場自動唸同一函式 sayDictationChar），
// 連按先停上一句不疊音（playParts 既有行為）。
async function openTrace(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    if (sessionStorage.getItem('seeded1556')) return;
    sessionStorage.setItem('seeded1556', '1');
    localStorage.setItem('chinesewords-exam-review-session', JSON.stringify({
      publisher: 'kangxuan', grade: 1, term: '上', exam: 'final', range: { from: 0, to: 6 }, seed: 1,
      zhuyinHint: false, round: 1, queue: ['一'], cursor: 0,
      records: { '一': { char: '一', lessonId: 'k1-00', first: null, best: null, rewrites: 0, done: false } },
      finished: false, startedAt: '2027-01-01T00:00:00.000Z',
    }));
  });
  await page.goto('./#/exam-review');
  const toggle = page.getByTestId('exam-trace-first');
  await expect(toggle).toBeVisible();
  if ((await toggle.getAttribute('aria-checked')) !== 'true') await toggle.click();
  await page.getByTestId('exam-start').click();
  await expect(page.getByTestId('exam-trace-progress')).toBeVisible();
}

for (const [width, height] of [[360, 640], [390, 844], [1280, 800]]) {
  test(`看板卡 1556 ${width}×${height}：描寫「再聽一次」鈕看得見、好按、不溢出`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openTrace(page);
    const btn = page.getByTestId('btn-trace-say');
    await expect(btn).toBeVisible();
    await expect(btn).toHaveAttribute('aria-label', '再聽一次');
    await expect(btn).toContainText('再聽一次');
    const m = await btn.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const span = el.querySelector('span:not(.art-slot)')!;
      return {
        w: r.width, h: r.height, right: r.right,
        spanDisplay: getComputedStyle(span).display,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    expect(m.spanDisplay).not.toBe('none');
    expect(m.h).toBeGreaterThanOrEqual(56);
    expect(m.w).toBeGreaterThan(120);
    expect(m.right).toBeLessThanOrEqual(width);
    expect(m.overflow).toBeLessThanOrEqual(0);
    // 連按兩下不報錯（播放中再按先停上一句，playParts 既有行為）
    await btn.click();
    await btn.click();
    await expect(page.getByTestId('exam-trace-progress')).toBeVisible();
  });
}
