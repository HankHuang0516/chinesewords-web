import { expect, test } from '@playwright/test';

test('《秋千》七字拼句：手機空格與字卡至少 72px，能拼完回地圖', async ({ page }, info) => {
  test.skip((page.viewportSize()?.width ?? 1024) > 760, '手機長句換行');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    localStorage.setItem('chinesewords-settings', JSON.stringify({ version: 1, voice: false }));
  });
  const answer = '你是我的好朋友';
  await page.goto('./#/lesson/k1-03/char/' + encodeURIComponent('友') + '/sentence');
  await page.getByTestId('btn-scatter').click();
  const slots = page.getByTestId('slot');
  const tiles = page.getByTestId('tile');
  await expect(slots).toHaveCount(answer.length);
  await expect(tiles).toHaveCount(answer.length);
  await expect(slots.first()).toBeVisible();

  // offsetWidth/Height give the actual layout size, not the bounding box of a rotated tile.
  const readSizes = (elements: Element[]) => elements.map(element => {
    const target = element as HTMLElement;
    const { left, right, top, bottom, x, y, width, height } = target.getBoundingClientRect();
    return { width: target.offsetWidth, height: target.offsetHeight, left, right, top, bottom,
      hit: target.contains(document.elementFromPoint(x + width / 2, y + height / 2)) };
  });
  const slotSizes = await slots.evaluateAll(readSizes);
  const tileSizes = await tiles.evaluateAll(readSizes);
  const min = (sizes: typeof slotSizes) => Math.min(...sizes.map(size => Math.min(size.width, size.height)));
  console.log(`${info.project.name}: 格 ${min(slotSizes)}px、字卡 ${min(tileSizes)}px、格點 ${slotSizes.filter(s => s.hit).length}/7、卡點 ${tileSizes.filter(s => s.hit).length}/7`);
  if (process.env.QA_SHOTS) await page.screenshot({ path: `${process.env.QA_SHOTS}/seven-${info.project.name}.jpg`, type: 'jpeg', quality: 80 });
  expect(min(slotSizes), '每個空格至少 72×72px').toBeGreaterThanOrEqual(72);
  expect(min(tileSizes), '每張字卡至少 72×72px').toBeGreaterThanOrEqual(72);
  const hint = await page.locator('.flow-sentence .build-prompt').boundingBox();
  expect(hint).not.toBeNull();
  const hintClearance = Math.min(...slotSizes.map(slot => slot.top)) - (hint!.y + hint!.height);
  console.log(`${info.project.name}: 提示空隙 ${hintClearance.toFixed(2)}px`);
  expect(hintClearance, '提示與第一排空格至少相隔 6px').toBeGreaterThanOrEqual(6);
  const { width, height, overflow } = await page.evaluate(() => ({
    width: innerWidth, height: innerHeight, overflow: document.documentElement.scrollWidth - innerWidth,
  }));
  for (const box of [...slotSizes, ...tileSizes]) {
    expect(box.hit).toBe(true);
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(width);
    expect(box.top).toBeGreaterThanOrEqual(0);
    expect(box.bottom).toBeLessThanOrEqual(height);
  }
  expect(overflow).toBeLessThanOrEqual(0);
  if (width < 550) expect(new Set(slotSizes.map(slot => Math.round(slot.top))).size).toBeGreaterThan(1);

  for (const [index, char] of Array.from(answer).entries()) {
    await page.locator(`[data-testid="tile"][data-char="${char}"]`).click();
    const slot = slots.nth(index);
    await slot.click();
    if (index + 1 < answer.length) await expect(slot).toHaveAttribute('data-filled', 'true');
  }
  await page.getByTestId('btn-next').click();
  await expect(page.getByTestId('station').first()).toBeVisible();
});

test('《小路》矮手機拼句不讓停用的箭頭蓋字卡，完成才出現', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 1024) > 760, '矮手機長句');
  await page.setViewportSize({ width: 360, height: 640 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    localStorage.setItem('chinesewords-settings', JSON.stringify({ version: 1, voice: false }));
  });
  await page.goto('./#/lesson/k1-06/char/' + encodeURIComponent('紅') + '/sentence');
  await page.getByTestId('btn-scatter').click();
  const next = page.getByTestId('btn-next');
  const tiles = page.getByTestId('tile');
  const slots = page.getByTestId('slot');
  const answer = '紅花白花好多花';
  await expect(tiles).toHaveCount(answer.length);
  await expect(tiles.filter({ hasText: '白' })).toBeVisible();
  await expect(next).toBeHidden();
  for (const [index, char] of Array.from(answer).entries()) {
    await page.locator(`[data-testid="tile"][data-char="${char}"]`).first().click();
    await slots.nth(index).click();
  }
  await expect(next).toBeVisible();
  await expect(next).toBeEnabled();
  await next.click();
  await expect(page.getByTestId('station').first()).toBeVisible();
});
