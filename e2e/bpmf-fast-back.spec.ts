import { expect, test } from '@playwright/test';

for (const flow of ['map-home', 'image-map', 'picture-map']) {
  test(`快速連點返回 ${flow} 只回一站`, async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('bpmf-voice-note-seen', '1');
      localStorage.setItem('bpmf-progress', JSON.stringify({
        version: 1,
        chars: { 'bpmf-01': Object.fromEntries(['ㄅ', 'ㄆ', 'ㄇ'].map(c => [
          c, { learnedAt: '2026-01-01T00:00:00Z', writeCount: 1, mistakes: 0 },
        ])) },
        quizStars: { 'bpmf-01': [3] },
        quizMistakes: [], storyRead: {}, totalSeconds: 0,
      }));
    });
    await page.goto('./#/');
    await page.getByTestId('lesson-card').first().click();
    await expect(page.getByTestId('station').first()).toBeVisible();
    if (flow === 'image-map') {
      await page.getByTestId('station').first().click();
      await expect(page.getByTestId('image-memory')).toBeVisible();
    }
    if (flow === 'picture-map') {
      await page.getByTestId('picquiz-station').first().click();
      await expect(page.getByTestId('picquiz-option').first()).toBeVisible();
    }
    const back = flow === 'map-home' ? page.getByRole('button', { name: '回首頁', exact: true })
      : page.getByTestId(flow === 'image-map' ? 'btn-flow-back' : 'btn-picquiz-back');
    // Same event loop: the first click has requested asynchronous traversal,
    // but the original button and route still exist for a second click.
    await back.evaluate(el => { (el as HTMLElement).click(); (el as HTMLElement).click(); })
      .catch(error => { if (!String(error).includes('Execution context was destroyed')) throw error; });
    await page.waitForTimeout(850);
    await expect(page).toHaveURL(flow === 'map-home' ? /#\/$/ : /#\/lesson\/bpmf-01$/);
    if (flow !== 'map-home') {
      await expect(page.getByTestId('station').first()).toBeVisible();
      await page.getByRole('button', { name: '回首頁', exact: true }).click();
      await expect(page).toHaveURL(/#\/$/);
    }
    await expect(page.getByTestId('lesson-card').first()).toBeVisible();
    await page.getByTestId('lesson-card').first().click();
    await expect(page.getByTestId('station').first()).toBeVisible();
  });
}
