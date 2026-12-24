import { expect, test } from '@playwright/test';

test('家長頁長課名和備份操作不讓 320px 手機橫向捲動', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/');
  await page.getByTestId('btn-parent').click();
  const hold = page.getByTestId('btn-parent-hold-modal');
  await hold.focus();
  await page.keyboard.down('Space');
  try {
    await expect(page.getByTestId('parent-total-time')).toBeVisible();
  } finally {
    await page.keyboard.up('Space');
  }

  await expect(page.getByTestId('parent-group-toggle').first()).toBeVisible();
  for (const g of await page.getByTestId('parent-group-toggle').all()) await g.click();
  const longLesson = page.getByTestId('parent-lesson').filter({
    has: page.getByRole('heading', { name: /讀書報告—佐賀的超級阿嬤/ }),
  });
  await expect(longLesson).toHaveCount(1);
  const noHorizontalScroll = () => expect.poll(() => page.evaluate(
    () => document.documentElement.scrollWidth,
  )).toBe(320);
  await noHorizontalScroll();

  const toggle = longLesson.getByTestId('parent-lesson-toggle');
  await toggle.click();
  await expect(longLesson.getByRole('list', { name: '逐字練習紀錄' })).toBeVisible();
  await noHorizontalScroll();

  for (const name of ['匯出進度', '匯入進度']) {
    const control = name === '匯出進度'
      ? page.getByRole('button', { name })
      : page.locator('label.parent-backup-label').filter({ hasText: name });
    await expect(control).toBeVisible();
    const box = (await control.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    expect(box.height).toBeGreaterThanOrEqual(56);
  }
  await page.getByRole('button', { name: '回首頁' }).click();
  await expect(page.getByTestId('btn-parent')).toBeVisible();
});
