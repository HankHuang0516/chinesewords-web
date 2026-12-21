import { expect, test, type Page } from '@playwright/test';

const key = 'chinesewords-progress';
const prior = { version: 1, quizStars: { 'k1-01': [3] }, totalSeconds: 50 };
const replacement = { version: 1, quizStars: { 'k1-03': [2] }, totalSeconds: 20 };
const storageStars = (page: Page) => page.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}').quizStars, key);

for (const mode of ['清除', '匯入'] as const) {
  test(`另一分頁${mode}進度後，已開啟的家長頁匯出最新紀錄`, async ({ context, page, baseURL }) => {
    const seed = new URL('qa-cross-tab-backup', baseURL).href;
    await page.route(seed, route => route.fulfill({ contentType: 'text/html', body: '<title>QA</title>' }));
    await page.goto(seed);
    await page.evaluate(({ key, prior }) => {
      localStorage.setItem('chinesewords-voice-note-seen', '1');
      localStorage.setItem(key, JSON.stringify(prior));
    }, { key, prior });
    const other = await context.newPage();
    await other.goto('./#/parent');
    await page.goto('./#/parent');
    const stars = page.locator('.r1-parent-stars');
    const otherStars = other.locator('.r1-parent-stars');
    await expect(stars).toHaveAttribute('aria-label', '測驗共 3 顆星');
    await expect(otherStars).toHaveAttribute('aria-label', '測驗共 3 顆星');

    if (mode === '清除') {
      await other.getByTestId('btn-clear-progress').click();
      await other.getByTestId('btn-clear-confirm').click();
      await expect(otherStars).toHaveAttribute('aria-label', '測驗共 0 顆星');
    } else {
      await other.locator('input[type=file]').setInputFiles({
        name: 'qa-snapshot.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(replacement)),
      });
      await other.getByRole('button', { name: '確認匯入', exact: true }).click();
      await expect(otherStars).toHaveAttribute('aria-label', '測驗共 2 顆星');
    }
    const expected = mode === '清除' ? {} : replacement.quizStars;
    expect(await storageStars(page)).toEqual(expected);

    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: '匯出進度' }).click();
    const stream = await (await downloading).createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(Buffer.from(chunk));
    const backup = JSON.parse(Buffer.concat(chunks).toString());
    expect(backup.quizStars).toEqual(expected);
    expect(await storageStars(page)).toEqual(expected);
  });
}
