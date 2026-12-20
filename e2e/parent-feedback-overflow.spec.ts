import { expect, test } from '@playwright/test';

for (const width of [320, 360, 390, 1280]) {
  test(`家長頁與意見回饋表單不橫向溢出（${width}px）`, async ({ page, baseURL }, info) => {
    await page.setViewportSize({ width, height: width === 1280 ? 800 : 640 });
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
    const open = page.getByTestId('btn-parent-feedback');
    await open.scrollIntoViewIfNeeded();
    // Measure in the default horizontal position, not after the browser scrolls to an overflowing control.
    await page.evaluate(() => window.scrollTo(0, window.scrollY));
    const entry = await open.evaluate(button => {
      const box = button.getBoundingClientRect();
      const section = button.parentElement!.getBoundingClientRect();
      const root = document.documentElement;
      return {
        overflow: root.scrollWidth - root.clientWidth,
        right: box.right, left: box.left, height: box.height, clientWidth: root.clientWidth,
        sectionLeft: section.left, sectionRight: section.right,
        centerHits: button.contains(document.elementFromPoint(
          box.left + box.width / 2, box.top + box.height / 2,
        )),
      };
    });
    console.log('feedback entry', info.project.name, width, entry);
    if (process.env.DOT_FEEDBACK_CAPTURE && width === 320) {
      await page.screenshot({ path: info.outputPath('feedback-entry.png') });
    }
    expect(entry.overflow, 'horizontal overflow before opening feedback').toBe(0);
    expect(entry.left).toBeGreaterThanOrEqual(entry.sectionLeft - 1);
    expect(entry.right).toBeLessThanOrEqual(entry.sectionRight + 1);
    expect(entry.right).toBeLessThanOrEqual(entry.clientWidth);
    expect(entry.height).toBeGreaterThanOrEqual(56);
    expect(entry.centerHits).toBe(true);
    await open.tap();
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
}
