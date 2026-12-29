import { expect, test } from '@playwright/test';

// #1330 guard: while the next background loads/decodes, the previous
// decoded background stays on screen (no grey-white flash). Old code
// swapped the <img> src immediately and fails this.
test('換頁換背景時舊背景連續存在，不露灰白', async ({ page }, testInfo) => {
  const size = testInfo.project.name === 'mobile' ? 'phone' : 'tablet';
  await page.route(`**/art/bg/quiz-${size}.webp`, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await page.goto('./#/');
  const bg = page.getByTestId('screen-bg');
  await expect(bg).toHaveAttribute('data-bg-id', `bg/home-${size}`);
  await expect.poll(() =>
    bg.locator('img').evaluate((img) => img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0),
  ).toBe(true);
  await page.evaluate(() => {
    const w = window as unknown as { __bgGaps: number; __bgStop: boolean };
    w.__bgGaps = 0;
    w.__bgStop = false;
    const tick = () => {
      const img = document.querySelector('.screen-bg-img');
      if (!(img instanceof HTMLImageElement) || !img.complete || img.naturalWidth === 0) w.__bgGaps += 1;
      if (!w.__bgStop) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.goto('./#/lesson/k1-01/quiz/0');
  await expect(bg).toHaveAttribute('data-bg-id', `bg/quiz-${size}`, { timeout: 10000 });
  const gaps = await page.evaluate(() => {
    const w = window as unknown as { __bgGaps: number; __bgStop: boolean };
    w.__bgStop = true;
    return w.__bgGaps;
  });
  expect(gaps).toBe(0);
});
