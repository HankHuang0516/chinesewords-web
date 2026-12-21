import { imageToStroke } from './bpmf-image-flow';
import { expect, test } from '@playwright/test';

const lessonPath = (id: string) => (url: URL) => url.pathname.endsWith('/content/' + id + '.json');
const first = 'bpmf-05';
const second = 'bpmf-06';

test('上一課的 404 晚回時，新課仍可開始寫字', async ({ page }) => {
  let release = () => {};
  let markRequested = () => {};
  const held = new Promise<void>(resolve => { release = resolve; });
  const requested = new Promise<void>(resolve => { markRequested = resolve; });
  await page.route(lessonPath(first), async route => {
    markRequested();
    await held;
    await route.fulfill({ status: 404, body: '' });
  });
  try {
    await page.goto('./#/lesson/' + first);
    await requested;
    await page.goto('./#/lesson/' + second);
    const station = page.getByTestId('station').first();
    await expect(station).toBeVisible();
    const response = page.waitForResponse(r => r.status() === 404 && lessonPath(first)(new URL(r.url())));
    release();
    await (await response).finished();
    // Let the intercepted fetch settle before asserting the old error did not replace the new screen.
    await page.waitForTimeout(250);
    await expect(station).toBeVisible();
    await station.click();
    await imageToStroke(page);
  } finally {
    release();
  }
});

test('目前開啟的課回 404 仍會顯示教材錯誤', async ({ page }) => {
  await page.route(lessonPath(second), route => route.fulfill({ status: 404, body: '' }));
  await page.goto('./#/lesson/' + second);
  await expect(page.locator('main')).toContainText('這一課還沒準備好');
  await expect(page.getByTestId('station')).toHaveCount(0);
});

for (const scenario of ['短暫回前景', '前景零頭累計', '離開頁面結算'] as const) {
  test('學習時間只計前景：' + scenario, async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-17T00:00:00Z') });
    await page.clock.pauseAt(new Date('2026-12-17T00:01:00Z'));
    await page.addInitScript(() => {
      let visible = true;
      Object.defineProperty(document, 'visibilityState', { get: () => visible ? 'visible' : 'hidden' });
      document.addEventListener('qa:visibility', event => {
        visible = (event as CustomEvent<boolean>).detail;
        document.dispatchEvent(new Event('visibilitychange'));
      });
    });
    await page.goto('./#/');
    await expect(page.getByTestId('lesson-card').first()).toBeVisible();
    const show = (detail: boolean) => page.evaluate(value => {
      document.dispatchEvent(new CustomEvent('qa:visibility', { detail: value }));
    }, detail);
    let expected = 0;
    if (scenario === '短暫回前景') {
      await show(false);
      await page.clock.runFor(9_500);
      await show(true);
      await page.clock.runFor(750);
      await show(false);
    } else if (scenario === '前景零頭累計') {
      await page.clock.runFor(600);
      await show(false);
      await page.clock.runFor(1_600);
      await show(true);
      await page.clock.runFor(600);
      await show(false);
      expected = 1;
    } else {
      await page.clock.runFor(1_200);
      await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
      await page.clock.runFor(2_000);
      expected = 1;
    }
    await expect.poll(() => page.evaluate(() => {
      const progress = JSON.parse(localStorage.getItem('bpmf-progress') ?? '{}');
      return progress.totalSeconds ?? 0;
    })).toBe(expected);
  });
}
