import { expect, test, type Page } from '@playwright/test';
import { unlockQuizzesForTest, unlockStoriesForTest } from './story-progress-fixture';

// 注音＋聲調整組最右端距邊框內緣 >= 6 CSS px（聲調不得掛在版面外）。
// tile 為生成圖框，框厚 8px；量整組（含 .ruby-tone）到 tile 內緣。
async function tileGaps(page: Page) {
  return page.locator('.tile .ruby').evaluateAll(els => els.map(el => {
    const tile = el.closest('.tile')!.getBoundingClientRect();
    const zhuyin = el.querySelector('.ruby-zhuyin')!.getBoundingClientRect();
    const tone = el.querySelector('.ruby-tone')?.getBoundingClientRect();
    const right = Math.max(zhuyin.right, tone?.right ?? -Infinity);
    const char = el.querySelector('.ruby-char')!.getBoundingClientRect();
    return {
      text: (el.textContent || '').trim(),
      gap: +(tile.right - 8 - right).toFixed(2),
      leftGap: +(char.left - (tile.left + 8)).toFixed(2),
    };
  }));
}

for (const width of [320, 360, 390, 1280]) {
  test(`注音＋聲調整組距 tile 邊框內緣 >=6px（寬 ${width}）`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1280 ? 800 : 844 });
    await unlockStoriesForTest(page, 'k1-01');
    await unlockQuizzesForTest(page, 'k1-01', 'k1-02');
    const failures: unknown[] = [];
    for (const route of [
      'lesson/k1-01/char/%E5%B7%A6/word',
      'lesson/k1-01/quiz/0',
      'lesson/k1-02/quiz/0',
    ]) {
      await page.goto('./#/' + route);
      await expect(page.locator('.tile .ruby').first()).toBeVisible();
      // 還沒寫對之前注音藏著、字放正中間；要量的是注音浮出來之後的位置
      await page.addStyleTag({ content: '.tile-board .ruby { transition: none !important; }' });
      await page.evaluate(() => document.querySelectorAll('.zhuyin-hidden').forEach(el => el.classList.remove('zhuyin-hidden')));
      const gaps = await tileGaps(page);
      expect(gaps.length, route).toBeGreaterThan(0);
      failures.push(...gaps.filter(g => g.gap < 6 || g.leftGap < 6).map(g => ({ route, ...g })));
    }
    // 例句/故事：整組（含聲調）不得超出畫面邊 6px 內
    for (const route of ['lesson/k1-01/char/%E5%B7%A6/sentence', 'lesson/k1-01/story']) {
      await page.goto('./#/' + route);
      await expect(page.locator('.ruby-zhuyin').first()).toBeVisible();
      const bad = await page.locator('.ruby').evaluateAll(els => els.flatMap(el => {
        const zhuyin = el.querySelector('.ruby-zhuyin');
        if (!zhuyin) return [];
        const tone = el.querySelector('.ruby-tone')?.getBoundingClientRect();
        const right = Math.max(zhuyin.getBoundingClientRect().right, tone?.right ?? -Infinity);
        return right > innerWidth - 6 ? [{ text: (el.textContent || '').trim(), right, innerWidth }] : [];
      }));
      failures.push(...bad.map(b => ({ route, ...b })));
    }
    expect(failures).toEqual([]);
  });
}
