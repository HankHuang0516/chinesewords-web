import { expect, test } from '@playwright/test';

const key = 'chinesewords-progress';
const prior = { version: 1, quizStars: { 'k1-01': [3] }, totalSeconds: 50 };

test('國小家長頁清除寫入被拒時保留進度，恢復寫入後才清除', async ({ page, baseURL }) => {
  const seed = new URL('qa-clear-storage', baseURL).href;
  await page.route(seed, route => route.fulfill({ contentType: 'text/html', body: '<title>QA fixture</title>' }));
  await page.goto(seed);
  await page.evaluate(({ key, prior }) => {
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    localStorage.setItem(key, JSON.stringify(prior));
  }, { key, prior });
  await page.goto('./#/parent');
  const stars = page.locator('.r1-parent-stars');
  await expect(stars).toHaveAttribute('aria-label', '測驗共 3 顆星');
  await page.evaluate(key => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && Object.keys(JSON.parse(value).quizStars ?? {}).length === 0) {
        document.documentElement.dataset.clearWriteDenied = 'true';
        throw new DOMException('Synthetic clear progress write rejection', 'QuotaExceededError');
      }
      original.call(this, name, value);
    };
    document.addEventListener('qa-allow-clear-write', () => { Storage.prototype.setItem = original; }, { once: true });
  }, key);
  await page.getByRole('button', { name: '清除進度', exact: true }).click();
  const dialog = page.getByRole('alertdialog', { name: '確定清除進度嗎' });
  const confirm = dialog.getByTestId('btn-clear-confirm');
  await confirm.click();
  await expect(page.locator('html')).toHaveAttribute('data-clear-write-denied', 'true');
  const stored = () => page.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}').quizStars, key);
  expect(await stored()).toEqual(prior.quizStars);
  await expect(stars).toHaveAttribute('aria-label', '測驗共 3 顆星', {timeout:1500});
  await expect(dialog.getByRole('alert')).toHaveText('這台裝置無法儲存變更，學習進度沒有清除。');
  await expect(confirm).toBeVisible();
  await page.evaluate(() => document.dispatchEvent(new Event('qa-allow-clear-write')));
  await confirm.click();
  await expect(dialog).toHaveCount(0);
  expect(await stored()).toEqual({});
  await page.reload();
  await expect(stars).toHaveAttribute('aria-label', '測驗共 0 顆星');
});
