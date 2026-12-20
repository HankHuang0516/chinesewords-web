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

test('返回頁面後以新的前景起點結算，保留不足一秒且不計背景', async ({ page }) => {
  await startClock(page);
  // Leave between the original 10 s interval boundaries. Capture a partial
  // second via pagehide as when the browser puts the page in its back cache.
  await page.clock.runFor(400);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await visible(page, false);
  await page.clock.runFor(10_200);
  expect(await seconds(page)).toBe(0);

  await visible(page, true);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await page.clock.runFor(10_200);
  expect(await seconds(page)).toBe(10);

  await visible(page, false); // 400 ms + 200 ms carry across foreground stretches.
  await page.clock.runFor(20_000);
  expect(await seconds(page)).toBe(10);
  await visible(page, true);
  await page.clock.runFor(500);
  await visible(page, false);
  expect(await seconds(page)).toBe(11);
});
