import { expect, test } from '@playwright/test';

test('家長清除進度後，另一已開啟分頁結算時間不復活舊紀錄', async ({ context, page, baseURL }) => {
  const key = 'chinesewords-progress';
  const seed = new URL('qa-seed', baseURL).href;
  await page.route(seed, r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>QA fixture</title>' }));
  await page.goto(seed);
  await page.evaluate(k => {
    const when = '2026-01-01T00:00:00Z';
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    localStorage.setItem(k, JSON.stringify({
      version: 1, chars: { 'k1-01': { '拍': { learnedAt: when, lastPracticedAt: when, writeCount: 1, mistakes: 0 } } },
      quizStars: { 'k1-01': [3] }, storyRead: { 'k1-01': true }, totalSeconds: 20, supporterConfirmed: true,
    }));
  }, key);

  const stale = await context.newPage();
  await stale.addInitScript(() => {
    let visibility = 'hidden';
    Object.defineProperty(document, 'visibilityState', { get: () => visibility, configurable: true });
    document.addEventListener('qa-parent-clear-visibility', e => {
      visibility = (e as CustomEvent<string>).detail;
      document.dispatchEvent(new Event('visibilitychange'));
    });
  });
  await stale.goto('./#/');
  await expect(stale.getByTestId('home-quiz-stars')).toContainText('3 顆星');

  await page.goto('./#/');
  const parent = page.getByTestId('btn-parent');
  await parent.scrollIntoViewIfNeeded();
  await parent.hover();
  await page.mouse.down();
  await expect(page.getByRole('heading', { name: '家長頁' })).toBeVisible();
  await page.mouse.up();
  await page.getByRole('button', { name: '清除進度', exact: true }).click();
  await page.getByRole('alertdialog', { name: '確定清除進度嗎' }).getByTestId('btn-clear-confirm').click();

  const saved = () => stale.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'), key);
  expect(await saved()).toMatchObject({ supporterConfirmed: true });
  expect((await saved()).quizStars).toEqual({});
  const elapsed = (await saved()).totalSeconds;
  const visibility = (detail: string) => stale.evaluate(detail => {
    document.dispatchEvent(new CustomEvent('qa-parent-clear-visibility', { detail }));
  }, detail);
  await visibility('visible');
  await stale.waitForTimeout(1350);
  await visibility('hidden');
  await expect.poll(async () => (await saved()).totalSeconds).toBeGreaterThan(elapsed);
  const final = await saved();
  expect(final.quizStars).toEqual({});
  expect(final.chars).toEqual({});
  expect(final.storyRead).toEqual({});
  expect(final.supporterConfirmed).toBe(true);
  await expect(stale.getByTestId('home-quiz-stars')).toContainText('0 顆星');
});
