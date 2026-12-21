import { expect, test, type Page } from '@playwright/test';

// 注音符號距邊框內緣 >= 6 CSS px（Hank 選 B；ㄅㄆㄇ無漢字＋聲調整組，量符號本身）。
async function seed(page: Page) {
  await page.addInitScript(() => localStorage.setItem('bpmf-progress', JSON.stringify({
    version: 1, totalSeconds: 0,
    chars: { 'bpmf-01': Object.fromEntries(['ㄅ', 'ㄆ', 'ㄇ'].map(c => [c, { learnedAt: '2026-12-18T00:00:00Z', writeCount: 1, mistakes: 0 }])) },
    quizStars: { 'bpmf-01': [3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3] }, quizMistakes: [], storyRead: {},
  })));
}

for (const width of [320, 360, 390, 1280]) {
  test(`注音符號距邊框內緣 >=6px（寬 ${width}）`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1280 ? 800 : width === 320 ? 568 : 844 });
    await seed(page);
    const failures: unknown[] = [];
    // 地圖站點：符號距站點框內緣（框厚 0，照實量）
    await page.goto('./#/lesson/bpmf-01');
    await expect(page.locator('.station-char').first()).toBeVisible();
    failures.push(...await page.locator('.station-char').evaluateAll(els => els.flatMap(el => {
      const frame = el.closest('.station')!.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const gap = +(frame.right - r.right).toFixed(2);
      const leftGap = +(r.left - frame.left).toFixed(2);
      return gap < 6 || leftGap < 6 ? [{ route: 'map', text: el.textContent, gap, leftGap }] : [];
    })));
    // 圖卡測驗選項：符號距選項框內緣（框厚 6px）
    await page.goto('./#/lesson/bpmf-01/picquiz/0');
    await expect(page.locator('.picquiz-option-symbol').first()).toBeVisible();
    failures.push(...await page.locator('.picquiz-option-symbol').evaluateAll(els => els.flatMap(el => {
      const frame = el.closest('.picquiz-option')!.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const gap = +(frame.right - 6 - r.right).toFixed(2);
      const leftGap = +(r.left - (frame.left + 6)).toFixed(2);
      return gap < 6 || leftGap < 6 ? [{ route: 'picquiz', text: el.textContent, gap, leftGap }] : [];
    })));
    // 小測驗選項 tile：符號（.ruby）距 tile 生成圖框內緣（框厚 8px）
    await page.goto('./#/lesson/bpmf-01/quiz/0');
    await expect(page.locator('.tile .ruby').first()).toBeVisible();
    failures.push(...await page.locator('.tile .ruby').evaluateAll(els => els.flatMap(el => {
      const frame = el.closest('.tile')!.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const gap = +(frame.right - 8 - r.right).toFixed(2);
      const leftGap = +(r.left - (frame.left + 8)).toFixed(2);
      return gap < 6 || leftGap < 6 ? [{ route: 'quiz', text: el.textContent, gap, leftGap }] : [];
    })));
    expect(failures).toEqual([]);
  });

  // #763：圓圓臉鈕／喇叭鈕命中區 >=56px（首頁/地圖/圖卡）
  test(`陪伴泡泡按鈕 >=56px（寬 ${width}）`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1280 ? 800 : width === 320 ? 568 : 844 });
    await seed(page);
    const small: unknown[] = [];
    for (const route of ['./#/', './#/lesson/bpmf-01', './#/lesson/bpmf-01/picquiz/0']) {
      await page.goto(route);
      await expect(page.locator('.companion-say').first()).toBeVisible();
      small.push(...await page.locator('.companion-face-btn, .companion-say').evaluateAll(
        (els, route) => els.flatMap(el => {
          const r = el.getBoundingClientRect();
          return r.width < 56 || r.height < 56
            ? [{ route, cls: el.className, w: +r.width.toFixed(1), h: +r.height.toFixed(1) }] : [];
        }), route));
    }
    expect(small).toEqual([]);
  });
}
