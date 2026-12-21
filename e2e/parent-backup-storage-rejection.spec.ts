import { expect, test } from '@playwright/test';

const key = 'chinesewords-progress';
const prior = { version: 1, quizStars: { 'k1-01': [3] }, totalSeconds: 50 };
const incoming = { version: 1, quizStars: { 'k1-01': [1] }, totalSeconds: 80 };

test('家長匯入時瀏覽器拒絕寫入，不會誤報成功且可再次確認', async ({ page, baseURL }) => {
  const seed = new URL('qa-backup-storage', baseURL).href;
  await page.route(seed, route => route.fulfill({contentType:'text/html',body:'<!doctype html><title>QA fixture</title>'}));
  await page.goto(seed);
  await page.evaluate(({ key, prior }) => {
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    localStorage.setItem(key, JSON.stringify(prior));
  }, { key, prior });
  await page.goto('./#/parent');
  await expect(page.getByRole('button', { name: '匯出進度' })).toBeVisible();
  await page.locator('input[type=file]').setInputFiles({
    name: 'qa-progress.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(incoming)),
  });
  const confirm = page.getByRole('button', { name: '確認匯入', exact:true });
  await expect(confirm).toBeVisible();
  await page.evaluate(key => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && JSON.parse(value).quizStars?.['k1-01']?.[0] === 1) {
        throw new DOMException('Synthetic progress write rejection', 'QuotaExceededError');
      }
      original.call(this, name, value);
    };
    document.addEventListener('qa-allow-progress-write', () => { Storage.prototype.setItem = original; }, {once:true});
  }, key);
  await confirm.click();
  const currentStars = () => page.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}').quizStars, key);
  expect(await currentStars()).toEqual(prior.quizStars);
  await expect(page.getByText('已匯入學習進度。', {exact:true})).toHaveCount(0, {timeout:2000});
  await expect(page.getByText('瀏覽器無法儲存這份進度，原有紀錄未變更。', {exact:true})).toBeVisible();
  await expect(confirm).toBeVisible();
  await expect(page.locator('.r1-parent-stars')).toHaveAttribute('aria-label', '測驗共 3 顆星');

  await page.evaluate(() => document.dispatchEvent(new Event('qa-allow-progress-write')));
  await confirm.click();
  await expect(page.getByText('已匯入學習進度。', {exact:true})).toBeVisible();
  expect(await currentStars()).toEqual(incoming.quizStars);
  await page.reload();
  await expect(page.getByRole('button', { name: '匯出進度' })).toBeVisible();
  expect(await currentStars()).toEqual(incoming.quizStars);
});
