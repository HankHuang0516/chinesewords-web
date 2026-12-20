import { expect, test } from '@playwright/test';

test('點外只關閉回饋表單，下一次觸控立即回首頁', async ({ page, baseURL }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const localOrigin = new URL(baseURL!).origin;
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== localOrigin || route.request().method() !== 'GET') return route.abort();
    return route.continue();
  });
  await page.goto('./#/');
  await page.getByTestId('btn-parent').press('Enter');
  await page.getByTestId('btn-parent-hold-modal').focus();
  await page.keyboard.down('Space');
  try {
    await expect(page.getByTestId('parent-total-time')).toBeVisible();
  } finally {
    await page.keyboard.up('Space');
  }
  const parentUrl = page.url();
  const home = page.getByRole('button', { name: '回首頁' });
  await page.getByTestId('btn-parent-feedback').tap();
  const sheet = page.getByTestId('parent-feedback-sheet');
  const suggestion = sheet.getByRole('radio', { name: '建議' });
  const backBox = (await home.boundingBox())!;
  const hit = await suggestion.evaluate((option, back) => {
    const sheet = option.closest('[data-testid="parent-feedback-sheet"]')!;
    const targetY = Math.max(sheet.getBoundingClientRect().top + 12, back.y + back.height / 2);
    const initial = option.getBoundingClientRect();
    sheet.scrollTop += initial.top + initial.height / 2 - targetY;
    const moved = option.getBoundingClientRect();
    const x = moved.left + moved.width / 2;
    const y = moved.top + moved.height / 2;
    return {
      x, y, sheetTop: sheet.getBoundingClientRect().top,
      hitsOption: option.contains(document.elementFromPoint(x, y)),
    };
  }, backBox);
  expect(hit.x).toBeGreaterThan(backBox.x);
  expect(hit.x).toBeLessThan(backBox.x + backBox.width);
  expect(hit.y).toBeGreaterThan(hit.sheetTop);
  expect(hit.y).toBeGreaterThan(backBox.y);
  expect(hit.y).toBeLessThan(backBox.y + backBox.height);
  console.log('feedback category', info.project.name, hit);
  if (process.env.DOT_FEEDBACK_CAPTURE) {
    await page.screenshot({ path: info.outputPath('feedback-layer.png') });
  }
  await page.touchscreen.tap(hit.x, hit.y);
  await expect(sheet).toBeVisible({ timeout: 1500 });
  await expect(suggestion).toHaveAttribute('aria-checked', 'true');
  expect(hit.hitsOption).toBe(true);
  await expect(page).toHaveURL(parentUrl);

  // Outside the sheet, but on top of the underlying home control: dismiss only.
  const outsideY = (backBox.y + hit.sheetTop) / 2;
  await page.touchscreen.tap(hit.x, outsideY);
  await expect(sheet).toHaveCount(0);
  await expect(page).toHaveURL(parentUrl);
  await expect(page.getByTestId('parent-total-time')).toBeVisible();
  // Do not wait out the click guard: the very next gesture must work.
  await page.touchscreen.tap(backBox.x + backBox.width / 2, backBox.y + backBox.height / 2);
  try {
    await expect(page.getByTestId('btn-parent')).toBeVisible({ timeout: 1500 });
  } finally {
    if (process.env.DOT_FEEDBACK_CAPTURE) {
      await page.screenshot({ path: info.outputPath('after-second-touch.png') });
    }
  }
});
