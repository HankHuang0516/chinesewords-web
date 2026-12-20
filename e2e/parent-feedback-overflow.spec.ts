import { expect, test } from '@playwright/test';

test('窄版意見回饋完整顯示聯絡標籤，表單不需橫向捲動', async ({ page, baseURL }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const localOrigin = new URL(baseURL!).origin;
  let sent = 0;
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== localOrigin) return route.abort();
    if (url.pathname.endsWith('/hub/feedback')) {
      sent++;
      return route.fulfill({ status: 200, json: {} });
    }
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
  await page.getByTestId('btn-parent-feedback').tap();
  const sheet = page.getByTestId('parent-feedback-sheet');
  const label = sheet.locator('label', { has: page.getByTestId('feedback-contact') });
  const layout = await label.evaluate(el => {
    const sheet = el.closest('[data-testid="parent-feedback-sheet"]')!;
    const bounds = sheet.getBoundingClientRect();
    const range = document.createRange();
    const text = [...el.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
    if (!text) throw new Error('Missing contact label');
    range.selectNodeContents(text);
    const textRects = Array.from(range.getClientRects());
    return {
      lines: textRects.length,
      right: Math.min(...textRects.map(rect => bounds.right - rect.right)),
      left: Math.min(...textRects.map(rect => rect.left - bounds.left)),
      overflow: sheet.scrollWidth - sheet.clientWidth,
    };
  });
  console.log('feedback layout', info.project.name, page.viewportSize(), layout);
  if (process.env.DOT_FEEDBACK_CAPTURE) {
    await label.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath('feedback-contact.png') });
  }
  expect(layout.overflow, 'horizontal overflow in the sheet').toBe(0);
  expect(layout.left).toBeGreaterThanOrEqual(6);
  expect(layout.right).toBeGreaterThanOrEqual(6);
  const submit = sheet.getByTestId('feedback-submit');
  const cancel = sheet.getByRole('button', { name: '取消' });
  await expect(submit).toBeVisible();
  await expect(cancel).toBeVisible();
  for (const button of [submit, cancel]) {
    const box = (await button.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(56);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  }
  await submit.tap();
  await expect(sheet.getByTestId('feedback-error')).toBeVisible();
  expect(sent).toBe(0);
  await cancel.tap();
  await expect(sheet).toHaveCount(0);
  expect(sent).toBe(0);
});
