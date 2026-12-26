import { BACK_BURST_MS } from '../src/navigation/back-burst';
import { expect, test } from '@playwright/test';

test('320px 圖卡複習中途返回後不被歷史重開，也不寫入成績', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => {
    if (sessionStorage.getItem('picture-quiz-history-seeded')) return;
    sessionStorage.setItem('picture-quiz-history-seeded', '1');
    localStorage.setItem('bpmf-voice-note-seen', '1');
    localStorage.setItem('bpmf-progress', JSON.stringify({
      version: 1,
      chars: { 'bpmf-01': Object.fromEntries(['ㄅ', 'ㄆ', 'ㄇ'].map(c => [
        c, { learnedAt: '2026-01-01T00:00:00Z', writeCount: 1, mistakes: 0 },
      ])) },
      quizStars: { 'bpmf-01': [3] },
      quizMistakes: [],
      storyRead: {},
      totalSeconds: 0,
    }));
  });

  const checkMap = () => expect(page).toHaveURL(/#\/lesson\/bpmf-01$/);
  const checkScore = async () => {
    const score = await page.evaluate(() => {
      const progress = JSON.parse(localStorage.getItem('bpmf-progress')!);
      return { stars: progress.quizStars, mistakes: progress.quizMistakes };
    });
    expect(score).toEqual({ stars: { 'bpmf-01': [3] }, mistakes: [] });
  };

  await page.goto('./#/');
  await page.locator('[data-testid="lesson-card"][data-lesson="bpmf-01"]').tap();
  await checkMap();
  const station = page.getByTestId('picquiz-station').first();
  await station.tap();
  const next = page.getByTestId('btn-picquiz-next');
  await expect(next).toBeDisabled();
  await page.locator('[data-testid="picquiz-option"]:not([data-char="ㄅ"])').first().tap();
  await expect(next).toBeDisabled();
  await page.locator('[data-testid="picquiz-option"][data-char="ㄅ"]').tap();
  await expect(next).toBeEnabled();
  await next.tap();
  await expect(page.locator('.flow-dots')).toHaveText(/2\s*\//);

  await page.getByTestId('btn-picquiz-back').tap();
  await checkMap();
  await checkScore();
  // 刻意再退一次；0.3 秒內的第二下會當成連按，留在地圖。
  await page.waitForTimeout(BACK_BURST_MS + 50);
  await page.goBack();
  await expect(page).toHaveURL(/#\/$/);
  await page.goForward();
  await checkMap();
  await page.goForward();
  await checkMap();
  await expect(station).toBeVisible();
  await expect(next).toHaveCount(0);

  await page.reload();
  await checkMap();
  await checkScore();
  await station.tap();
  await expect(page.locator('.flow-dots')).toHaveText(/1\s*\//);
  await expect(next).toBeDisabled();
});
