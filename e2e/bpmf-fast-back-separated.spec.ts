import { expect, test, type Page } from '@playwright/test';
import { BACK_BURST_MS } from '../src/navigation/back-burst';

declare global { interface Window { backClicks: number[]; backPops: { at: number; hash: string }[] } }
const map = /#\/lesson\/bpmf-01$/;
const home = /#\/$/;
// 機器慢的時候，想隔 100 毫秒按第二下，實際可能隔 200 毫秒。所以一律看
// 兩下真正的間隔再決定該停在哪裡；固定間隔 200、290、350 在 tests/back-burst.test.ts。
const recordBacks = (page: Page) => page.addInitScript(() => {
  window.backClicks = [];
  window.backPops = [];
  window.addEventListener('click', event => window.backClicks.push(event.timeStamp), true);
  window.addEventListener('popstate', event => window.backPops.push({ at: event.timeStamp, hash: location.hash }), true);
});
const isBurst = async (page: Page) => {
  const [first, second] = await page.evaluate(() => window.backClicks.slice(-2));
  console.log('back click gap:', second - first);
  return second - first < BACK_BURST_MS;
};

for (const gap of [40, 100, 350]) {
  test(`同一座標返回連按 ${gap}ms`, async ({ page }) => {
    await recordBacks(page);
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
    const burst = await isBurst(page);
    await expect(page).toHaveURL(burst ? map : home);
    if (burst) {
      await page.getByRole('button', {name:'回首頁',exact:true}).click();
      await expect(page).toHaveURL(/#\/$/);
    }
  });
}

for (const gap of [40, 100, 450]) {
  test(`瀏覽器返回（手機返回鍵、左緣滑也走這條）連退 ${gap}ms`, async ({ page }) => {
    await recordBacks(page);
    await page.goto('./#/');
    await page.getByTestId('lesson-card').first().click();
    await page.getByTestId('station').first().click();
    await expect(page.getByTestId('image-memory')).toBeVisible();
    await page.evaluate(() => { window.backPops = []; });
    await page.evaluate(ms => { history.back(); setTimeout(() => history.back(), ms); }, gap);
    await page.waitForTimeout(gap + 700);
    const pops = await page.evaluate(() => window.backPops);
    console.log('browser back timing:', pops);
    const atMap = pops.findIndex(pop => /^#\/lesson\/bpmf-01$/.test(pop.hash));
    const atHome = pops.findIndex(pop => pop.hash === '#/');
    expect(atMap).toBe(0);
    expect(atHome).toBeGreaterThan(atMap);
    const burst = pops[atHome].at - pops[atMap].at < BACK_BURST_MS;
    await expect(page).toHaveURL(burst ? map : home);
    if (burst) {
      // 被擋的那一下不可以吃掉之後的返回：畫面還在地圖，再退一次就回首頁。
      await expect(page.getByTestId('station').first()).toBeVisible();
      await page.evaluate(() => history.back());
      await expect(page).toHaveURL(home);
    }
    await expect(page.getByTestId('lesson-card').first()).toBeVisible();
  });
}

test('真 Chromium 觸控同位置100ms連按只回一站', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'CDP touch is Chromium only');
  await recordBacks(page);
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
  await expect(page).toHaveURL(await isBurst(page) ? map : home);
});
