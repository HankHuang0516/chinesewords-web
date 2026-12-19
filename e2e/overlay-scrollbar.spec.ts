import { expect, test } from '@playwright/test';

test('長課地圖：手機可拖動滑桿，單點仍穿透至下方按鈕', async ({ page, context, browserName }, info) => {
  const width = page.viewportSize()?.width ?? 0;
  test.skip(browserName !== 'chromium' || width > 412, '原生行動觸控事件需要 Chromium CDP');
  await page.addInitScript(() => localStorage.setItem('chinesewords-voice-note-seen', '1'));
  await page.goto('./#/lesson/k1-00');
  await expect(page.getByTestId('station').first()).toBeVisible();
  const thumb = page.getByTestId('overlay-scrollbar-thumb');
  const rail = page.getByTestId('overlay-scrollbar');
  await expect(thumb).toBeVisible();

  const scroll = () => page.evaluate(() => {
    const node = document.scrollingElement!;
    return { y: node.scrollTop, max: node.scrollHeight - node.clientHeight, overflowX: node.scrollWidth - node.clientWidth };
  });
  expect((await scroll()).max).toBeGreaterThan(24);
  expect((await scroll()).overflowX).toBeLessThanOrEqual(1);
  const origin = (await thumb.boundingBox())!;
  const track = (await rail.boundingBox())!;
  const x = Math.round(origin.x + origin.width / 2);
  const distance = (track.height - origin.height) * 0.55;

  // Place a harmless control directly under the scrollbar to verify real click-through.
  await page.evaluate(({ x, y }) => {
    const button = document.createElement('button');
    button.textContent = '邊緣按鈕測試';
    button.dataset.testid = 'edge-qa-control';
    button.dataset.clicks = '0';
    button.style.cssText = `position:fixed;top:${y - 18}px;right:0;width:${innerWidth - x + 16}px;height:36px;z-index:89`;
    button.addEventListener('click', () => { button.dataset.clicks = String(Number(button.dataset.clicks) + 1); });
    document.body.append(button);
  }, { x, y: Math.round(origin.y + origin.height / 2) });
  const edge = page.getByTestId('edge-qa-control');
  await page.touchscreen.tap(x, Math.round(origin.y + origin.height / 2));
  await expect(edge).toHaveAttribute('data-clicks', '1');

  const touch = await context.newCDPSession(page);
  async function drag(delta: number) {
    const pos = (await thumb.boundingBox())!;
    const y = pos.y + pos.height / 2;
    for (let i = 0; i <= 12; i++) {
      await touch.send('Input.dispatchTouchEvent', { type: i === 0 ? 'touchStart' : 'touchMove', touchPoints: [{ x, y: y + delta * i / 12 }] });
      await page.waitForTimeout(18);
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  if (process.env.QA_SHOTS) await page.screenshot({ path: `${process.env.QA_SHOTS}/overlay-before-gesture-${info.project.name}.jpg`, type: 'jpeg', quality: 75 });
  await drag(distance);
  if (process.env.QA_SHOTS) await page.screenshot({ path: `${process.env.QA_SHOTS}/overlay-after-drag-${info.project.name}.jpg`, type: 'jpeg', quality: 75 });
  await expect.poll(async () => { const { y, max } = await scroll(); return y / max; }, { timeout: 2300, message: '向下拖曳滑桿應帶動長課地圖' }).toBeGreaterThan(0.32);
  await expect(edge).toHaveAttribute('data-clicks', '1');
  console.log('touch drag down:', await scroll());
  await drag(-distance);
  await expect.poll(async () => (await scroll()).y, { timeout: 2300 }).toBeLessThan(30);
  expect((await scroll()).overflowX).toBeLessThanOrEqual(1);
  await page.touchscreen.tap(x, Math.round(origin.y + origin.height / 2));
  await expect(edge).toHaveAttribute('data-clicks', '2');
  await edge.evaluate((node) => node.remove());
  await page.getByTestId('station').first().tap();
  await expect(page.getByTestId('writer-box')).toBeVisible();
});
