import { expect, test } from '@playwright/test';

const edition = (id: string) => `[data-testid="version-chip"][data-version="${id}"]`;
const card = (id: string) => `[data-testid="lesson-card"][data-lesson="${id}"]`;
const nani = ['nani-g1-a-l01', 'nani-g1-b-l12'];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('chinesewords-voice-note-seen', '1'));
});

test('南一上下學期入口切換正確，重整與返回仍保留所選版本', async ({ page }, info) => {
  await page.goto('./#/');
  await expect(page.locator(card('k1-00'))).toBeVisible();
  await page.locator(edition('n')).click();
  await expect(page.locator(edition('n'))).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('lesson-card')).toHaveCount(20);
  await expect(page.locator(card('k1-00'))).toHaveCount(0);
  await page.reload();
  await expect(page.locator(edition('n'))).toHaveAttribute('aria-pressed', 'true');
  for (const id of nani) {
    await page.locator(card(id)).click();
    await expect(page).toHaveURL(new RegExp('#/lesson/' + id + '$'));
    await expect(page.getByTestId('station').first()).toBeVisible();
    if (process.env.QA_SHOTS && id === nani[0]) {
      await page.screenshot({ path: `${process.env.QA_SHOTS}/nani-map-${info.project.name}.jpg`, type: 'jpeg', quality: 77 });
    }
    await page.goBack();
    await expect(page.locator(edition('n'))).toHaveAttribute('aria-pressed', 'true');
  }
});

test('舊存檔若指向尚未開放的翰林，不會進空白課表', async ({ page }) => {
  const fixture = './qa-edition-fixture';
  await page.route('**/qa-edition-fixture', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>QA</title>' }));
  await page.goto(fixture);
  await page.evaluate(() => localStorage.setItem('chinesewords-version', 'h'));
  await page.goto('./#/');
  await expect(page.locator(edition('h'))).toBeDisabled();
  await expect(page.locator(edition('h'))).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator(edition('k'))).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator(card('k1-00'))).toBeVisible();
  await expect(page.locator(card(nani[0]))).toHaveCount(0);
});

test('南一上下學期地圖不請求不存在的預載錄音', async ({ page }) => {
  const failedAudio: string[] = [];
  const isVoice = (url: string) => /\/voice\/.+\.mp3(?:\.b64)?(?:[?#]|$)/.test(url);
  page.on('response', response => {
    const type = response.headers()['content-type'] ?? '';
    // Preview may serve SPA HTML for missing assets; that is not a recording either.
    if (isVoice(response.url()) && (response.status() >= 400 || type.includes('text/html'))) {
      failedAudio.push(`${response.status()} ${type} ${new URL(response.url()).pathname}`);
    }
  });

  await page.goto('./#/');
  await page.locator(edition('n')).click();
  for (const id of ['nani-g1-a-l01', 'nani-g1-b-l01']) {
    const index = page.waitForResponse(response => response.url().endsWith(`/voice/${id}/index.json`));
    await page.locator(card(id)).click();
    await expect(page.getByTestId('station').first()).toBeVisible();
    expect((await index).ok()).toBe(true);
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    await page.goBack();
    await expect(page.locator(edition('n'))).toHaveAttribute('aria-pressed', 'true');
  }
  expect(failedAudio).toEqual([]);
});
