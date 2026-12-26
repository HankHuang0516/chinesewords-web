import { expect, test } from '@playwright/test';

for (const gap of [40, 100, 350]) {
  test(`同一座標返回連按 ${gap}ms`, async ({ page }) => {
    await page.goto('./#/');
    await page.getByTestId('lesson-card').first().click();
    await page.getByTestId('station').first().click();
    await expect(page.getByTestId('image-memory')).toBeVisible();
    const box = (await page.getByTestId('btn-flow-back').boundingBox())!;
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    await page.mouse.click(x, y);
    await page.waitForTimeout(gap);
    await page.mouse.click(x, y);
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(gap < 180 ? /#\/lesson\/bpmf-01$/ : /#\/$/);
    if (gap < 180) {
      await page.getByRole('button', {name:'回首頁',exact:true}).click();
      await expect(page).toHaveURL(/#\/$/);
    }
  });
}

test('真 Chromium 觸控同位置100ms連按只回一站', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'CDP touch is Chromium only');
  await page.setViewportSize({width:390,height:844});
  await page.goto('./#/');
  await page.getByTestId('lesson-card').first().tap();
  await page.getByTestId('station').first().tap();
  await expect(page.getByTestId('image-memory')).toBeVisible();
  const q = (await page.getByTestId('btn-flow-back').boundingBox())!;
  const x = q.x + q.width / 2, y = q.y + q.height / 2;
  const cdp = await context.newCDPSession(page);
  const tap = async () => {
    await cdp.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[{x,y,id:1}]});
    await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]});
  };
  await tap(); await page.waitForTimeout(100); await tap();
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/#\/lesson\/bpmf-01$/);
});
