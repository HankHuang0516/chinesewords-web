import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

// 看板 #985：ㄅㄆㄇ小測驗完成畫面左「再玩一次」、右「下一關」首屏不用滑；
// 下一關＝站點順序下一站（圖卡複習）；圖卡複習是最後一站，右鈕明寫「回地圖」。
const lesson = JSON.parse(readFileSync('public/content/bpmf-01.json', 'utf-8'));
const symbols: string[] = lesson.groups[0];

async function seed(page: Page) {
  const now = '2026-12-24T00:00:00.000Z';
  await page.addInitScript(([chars, now]) => {
    localStorage.setItem('bpmf-progress', JSON.stringify({
      version: 1,
      chars: { 'bpmf-01': Object.fromEntries(chars.map((c: string) => [c, {
        learnedAt: now, writeCount: 1, mistakes: 0, lastPracticedAt: now,
      }])) },
      quizStars: {}, quizMistakes: [], storyRead: {}, totalSeconds: 0,
    }));
    localStorage.setItem('bpmf-voice-note-seen', '1');
  }, [symbols, now] as const);
}

async function dragTileToSlot(page: Page, char: string) {
  const tile = page.locator(`[data-testid="tile"][data-char="${char}"]`).first();
  const slot = page.locator('[data-testid="slot"]').first();
  const tb = await tile.boundingBox();
  const sb = await slot.boundingBox();
  if (!tb || !sb) throw new Error(`找不到字卡 ${char} 或格子`);
  await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2);
  await page.mouse.down();
  await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2, { steps: 12 });
  await page.mouse.up();
}

async function expectFirstScreenRow(page: Page, leftId: string, rightId: string) {
  for (const size of [
    { width: 360, height: 640 },
    { width: 390, height: 730 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(size);
    await page.waitForTimeout(300);
    const left = await page.getByTestId(leftId).boundingBox();
    const right = await page.getByTestId(rightId).boundingBox();
    expect(left, `${leftId} @${size.width}`).not.toBeNull();
    expect(right, `${rightId} @${size.width}`).not.toBeNull();
    // 左重做、右下一關；同列、首屏完整可見、高度 >= 56、不用滑
    expect(left!.x).toBeLessThan(right!.x);
    expect(Math.abs(left!.y - right!.y)).toBeLessThan(2);
    for (const box of [left!, right!]) {
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(size.height);
      expect(box.height).toBeGreaterThanOrEqual(56);
    }
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  }
  await page.setViewportSize({ width: 390, height: 730 });
}

test('小測驗完成左再玩一次右下一關首屏，下一關進圖卡複習，最後一站明寫回地圖', async ({ page }) => {
  await seed(page);
  await page.setViewportSize({ width: 390, height: 730 });
  await page.goto('./?qa=1#/lesson/bpmf-01/quiz/0');
  for (const item of lesson.quizzes[0].items) {
    await dragTileToSlot(page, item.answer);
    await expect(page.getByText('答對了')).toBeVisible();
    await page.getByTestId('btn-next').click();
  }
  await expect(page.getByTestId('quiz-finished')).toBeVisible();
  await expect(page.getByTestId('btn-retry')).toHaveText(/再玩一次/);
  await expect(page.getByTestId('btn-next-level')).toHaveText(/下一關/);
  await expectFirstScreenRow(page, 'btn-retry', 'btn-next-level');

  // 下一關實走：進圖卡複習
  await page.getByTestId('btn-next-level').click();
  await expect(page).toHaveURL(/#\/lesson\/bpmf-01\/picquiz\/0/);
  const next = page.getByTestId('btn-picquiz-next');
  for (let q = 0; q < symbols.length * 2; q++) {
    // 題序經 questionSequence 重排，逐題點選項直到答對（答錯不扣心）
    for (const c of symbols) {
      await page.getByTestId('picquiz-option').and(page.locator(`[data-char="${c}"]`)).click();
      if (await next.isEnabled()) break;
    }
    await expect(next).toBeEnabled();
    await next.click();
  }
  // 圖卡複習是本課最後一站：完成畫面右鈕明寫回地圖，不假裝有下一關
  await expect(page.getByTestId('picquiz-finished')).toBeVisible();
  await expect(page.getByTestId('btn-next-level')).toHaveCount(0);
  await expect(page.getByTestId('btn-back-map')).toHaveText(/回地圖/);
  await expect(page.getByText('這是最後一關了')).toBeVisible();
  await expectFirstScreenRow(page, 'btn-picquiz-retry', 'btn-back-map');
  await page.getByTestId('btn-back-map').click();
  await expect(page).toHaveURL(/#\/lesson\/bpmf-01$/);
});
