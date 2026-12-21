import { expect, test } from '@playwright/test';

test('匯入圖卡備份後，舊分頁結算時間不覆蓋圖卡星數與解鎖狀態', async ({ context, page, baseURL }) => {
  const key = 'bpmf-progress';
  const lesson = 'bpmf-01';
  const old = { version: 1, quizStars: { [lesson]: [1] }, totalSeconds: 20, supporterConfirmed: false };
  const sparse = [2, ...Array<null>(9).fill(null), 3];
  const replacement = { version: 1, quizStars: { [lesson]: sparse }, totalSeconds: 95, supporterConfirmed: true };
  const seed = new URL('qa-backup-seed', baseURL).href;
  await page.route(seed, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>QA fixture</title>' }));
  await page.goto(seed);
  await page.evaluate(({ key, old }) => {
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    localStorage.setItem(key, JSON.stringify(old));
  }, { key, old });

  const stale = await context.newPage();
  await stale.addInitScript(() => {
    let visible = false;
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visible ? 'visible' : 'hidden' });
    document.addEventListener('qa-backup-visibility', e => {
      visible = (e as CustomEvent<boolean>).detail;
      document.dispatchEvent(new Event('visibilitychange'));
    });
  });
  const setVisible = (value: boolean) => stale.evaluate(value =>
    document.dispatchEvent(new CustomEvent('qa-backup-visibility', { detail: value })), value);
  await stale.goto('./#/');
  await expect(stale.getByTestId('home-quiz-stars')).toContainText('1 顆星');

  await page.goto('./#/parent');
  await page.getByLabel('匯入進度').setInputFiles({
    name: 'picture-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(replacement)),
  });
  const dialog = page.getByRole('group', { name: '確認匯入' });
  await expect(dialog).toBeVisible();
  const saved = () => stale.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{}'), key);
  expect((await saved()).quizStars[lesson]).toEqual([1]);
  await dialog.getByRole('button', { name: '確認匯入', exact: true }).click();
  await expect(page.getByText('已匯入學習進度。')).toBeVisible();
  const stars = { [lesson]: [2, ...Array<number>(9).fill(0), 3] };
  const restored = await saved();
  expect(restored).toMatchObject({ quizStars: stars, supporterConfirmed: true });

  // The first tab can no longer accrue time; the next increment must come from the old tab.
  await page.close();
  const before = (await saved()).totalSeconds;
  await setVisible(true);
  await stale.waitForTimeout(1350);
  await setVisible(false);
  await expect.poll(async () => (await saved()).totalSeconds).not.toBe(before);
  const after = await saved();
  expect(after, '舊分頁寫入學習時間後仍應保留新備份').toMatchObject({ quizStars: stars, supporterConfirmed: true });
  expect(after.totalSeconds).toBeGreaterThan(before);
  await expect(stale.getByTestId('home-quiz-stars')).toContainText('5 顆星');
  await stale.reload();
  await expect(stale.getByTestId('home-quiz-stars')).toContainText('5 顆星');
  await stale.locator('[data-testid="lesson-card"][data-lesson="bpmf-01"]').tap();
  await expect(stale.getByTestId('picquiz-station')).toHaveAttribute('data-state', 'done');
});
