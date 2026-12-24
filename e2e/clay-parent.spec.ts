import { expect, test } from '@playwright/test';

test('家長頁仍須長按，課程紀錄可展開，取消不會清除', async ({ page }, info) => {
  await page.goto('./#/');
  const entry = page.getByTestId('btn-parent');
  const disc = entry.locator('img[data-art-id="ui/stage-skins/parent-hold-disc"]');
  await expect.poll(() => disc.evaluate(e => e instanceof HTMLImageElement && e.naturalWidth > 0)).toBe(true);
  if (process.env.CLAY_PARENT_CAPTURE && info.project.name !== 'webkit-ipad') {
    await page.screenshot({ path: `${process.env.CLAY_PARENT_CAPTURE}/entry-${info.project.name}.png` });
  }
  await entry.click();
  await expect(page.getByText('長按 2 秒')).toBeVisible();
  await expect(page.getByTestId('parent-total-time')).toHaveCount(0);
  const gate = page.getByTestId('parent-hold-panel');
  await expect(gate).toBeVisible();
  const holdButton = page.getByTestId('btn-parent-hold-modal');
  // WebKit's touch-enabled browser profile is not a mouse-hold fixture.
  // Exercise the same two-second accessible gate with a real keyboard hold.
  const keyboard = info.project.name === 'webkit-ipad';
  if (keyboard) {
    await holdButton.focus();
    await page.keyboard.down('Space');
  } else {
    const pos = (await holdButton.boundingBox())!;
    await page.mouse.move(pos.x + pos.width / 2, pos.y + pos.height / 2);
    await page.mouse.down();
  }
  try {
    await expect(gate.locator('.parent-hold-progress')).toBeVisible();
    await expect(page.getByTestId('parent-total-time')).toBeVisible();
  } finally {
    if (keyboard) await page.keyboard.up('Space');
    else await page.mouse.up();
  }
  const bg = page.getByTestId('screen-bg');
  await expect(bg).toHaveAttribute('data-bg-id', `bg/parent-${info.project.name === 'mobile' ? 'phone' : 'tablet'}`);
  const title = page.getByRole('heading', { name: '家長頁' });
  for (const img of [bg.locator('img'), title.locator('img')]) {
    await expect.poll(() => img.evaluate(e => e instanceof HTMLImageElement && e.naturalWidth > 0)).toBe(true);
  }
  await expect(page.getByTestId('parent-group-toggle').first()).toBeVisible();
  for (const g of await page.getByTestId('parent-group-toggle').all()) await g.click();
  const lesson = page.locator('[data-lesson="k1-01"]');
  const toggle = lesson.getByTestId('parent-lesson-toggle');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  const checkTargetSize = async () => {
    const button = (await toggle.boundingBox())!;
    expect(Math.min(button.width, button.height)).toBeGreaterThanOrEqual(56);
  };
  const records = lesson.getByRole('list', { name: '逐字練習紀錄' });
  await checkTargetSize();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await checkTargetSize();
  await expect(records).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  if (process.env.CLAY_PARENT_CAPTURE && info.project.name !== 'webkit-ipad') {
    await page.screenshot({ path: `${process.env.CLAY_PARENT_CAPTURE}/${info.project.name}.png` });
  }
  await page.getByTestId('btn-clear-progress').click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.getByRole('button', { name: '不要' }).click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(records).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(records).toHaveCount(0);
  await page.getByRole('button', { name: '回首頁' }).click();
  await expect(entry).toBeVisible();
});
