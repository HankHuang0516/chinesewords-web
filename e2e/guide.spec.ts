import { expect, test } from '@playwright/test';

// 看板 #179：每一關首次手勢引導——顯示、操作即淡出、同關第二次不播、清除進度（QA 重設）再播
test('拼詞首次引導：不阻塞拖曳、操作淡出、第二次不重播', async ({ page }) => {
  await page.goto(`./#/lesson/k1-01/char/${encodeURIComponent('拍')}/word`);
  const guide = page.locator('[data-testid="gesture-guide"]');
  await expect(guide).toBeVisible();
  await expect(guide).toHaveAttribute('data-guide-kind', 'drag');
  // 引導顯示中直接拖正確字卡到第一格（不被擋）
  const tile = page.locator('[data-testid="tile"][data-char="拍"]').first();
  const slot = page.locator('[data-testid="slot"][data-index="0"]');
  const tb = await tile.boundingBox();
  const sb = await slot.boundingBox();
  if (!tb || !sb) throw new Error('找不到字卡或格子');
  await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2);
  await page.mouse.down();
  await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2, { steps: 12 });
  await page.mouse.up();
  await expect(slot).toHaveAttribute('data-filled', 'true');
  await expect(guide).toHaveCount(0);
  // 同關第二次進入不重播
  await page.reload();
  await expect(page.locator('[data-testid="slot"]').first()).toBeVisible();
  await page.waitForTimeout(800);
  await expect(page.locator('[data-testid="gesture-guide"]')).toHaveCount(0);
  // QA 重設（清除進度）後再播
  await page.evaluate(() => localStorage.removeItem('chinesewords-progress'));
  await page.reload();
  await expect(page.locator('[data-testid="gesture-guide"]')).toBeVisible();
});

test('筆順描寫首次引導：進描寫階段才顯示 trace', async ({ page }) => {
  await page.goto(`./#/lesson/k1-01/char/${encodeURIComponent('拍')}/stroke`);
  await expect(page.locator('[data-testid="writer-box"]')).toHaveAttribute('data-phase', 'quiz', {
    timeout: 30_000,
  });
  const guide = page.locator('[data-testid="gesture-guide"]');
  await expect(guide).toBeVisible();
  await expect(guide).toHaveAttribute('data-guide-kind', 'trace');
});
