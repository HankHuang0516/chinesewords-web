import { expect, test, type Page } from '@playwright/test';

async function startClock(page: Page) {
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 1_000);
  await page.addInitScript(() => {
    let visible = true;
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visible ? 'visible' : 'hidden' });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => !visible });
    window.addEventListener('qa-tab-visibility', (event) => {
      visible = (event as CustomEvent<boolean>).detail;
      document.dispatchEvent(new Event('visibilitychange'));
    });
  });
  await page.goto('./#/');
  await expect(page.getByTestId('lesson-card').first()).toBeVisible();
}

async function visible(page: Page, value: boolean) {
  await page.evaluate(state => window.dispatchEvent(new CustomEvent('qa-tab-visibility', { detail: state })), value);
}

async function seconds(page: Page) {
  return await page.evaluate(() => {
    const key = Object.keys(localStorage).find(candidate => candidate.endsWith('-progress'));
    return key ? JSON.parse(localStorage.getItem(key) ?? '{}').totalSeconds ?? 0 : 0;
  });
}

test('整段在背景不計時；連續在前景才增加 10 秒', async ({ page }) => {
  await startClock(page);
  await visible(page, false);
  await page.clock.runFor(10_200);
  expect(await seconds(page)).toBe(0);

  await visible(page, true);
  await page.clock.runFor(10_200);
  expect(await seconds(page)).toBe(10);
});

test('切回前景不倒算前一段在背景的時間', async ({ page }) => {
  test.skip(true, 'https://github.com/HankHuang0516/qa-playbook/issues/34');
  await startClock(page);
  await visible(page, false);
  await page.clock.runFor(9_500);
  await visible(page, true);
  await page.clock.runFor(750);
  expect(await seconds(page), '只回前景 0.75 秒，不應存滿 10 秒').toBeLessThanOrEqual(1);
});
