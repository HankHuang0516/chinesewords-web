import { expect, test, type Page } from '@playwright/test';
import { BACK_BURST_MS } from '../src/navigation/back-burst';
import { unlockStoriesForTest } from './story-progress-fixture';

type ClickLog = { label: string; at: number; x: number; y: number; detail: number; trusted: boolean; hash: string };
declare global { interface Window { burstClickLog: ClickLog[]; burstPopLog: { at: number; hash: string }[] } }
const map = /#\/lesson\/k1-01$/;
const home = /#\/$/;
async function enter(page: Page, screen: 'stroke' | 'quiz' | 'story') {
  await page.addInitScript(() => {
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    window.burstClickLog = [];
    window.addEventListener('click', (event) => {
      const button = event.target instanceof Element ? event.target.closest('button') : null;
      if (button) window.burstClickLog.push({
        label: (button.getAttribute('aria-label') || button.textContent || '').trim(),
        at: event.timeStamp, x: event.clientX, y: event.clientY,
        detail: event.detail, trusted: event.isTrusted, hash: location.hash,
      });
    }, true);
    window.burstPopLog = [];
    window.addEventListener('popstate', (event) => window.burstPopLog.push({ at: event.timeStamp, hash: location.hash }), true);
  });
  if(screen !== 'stroke') await unlockStoriesForTest(page, 'k1-01');
  await page.goto('./#/');
  await page.locator('[data-testid=lesson-card][data-lesson=k1-01]').click();
  if (screen === 'stroke') {
    await page.locator('[data-testid=station][data-char=拍]').click();
    await expect(page.getByTestId('writer-box')).toBeVisible();
    return page.getByTestId('btn-flow-back');
  }
  if (screen === 'quiz') {
    await page.evaluate(() => { location.hash += '/quiz/0'; });
    await expect(page.getByTestId('slot')).toBeVisible();
  } else {
    await page.evaluate(() => { location.hash += '/story'; });
    await expect(page.getByTestId('story-page')).toBeVisible();
  }
  return page.getByRole('button',{name:'回地圖',exact:true});
}
// 機器慢的時候，想隔 100 毫秒按第二下，實際可能隔 200 毫秒。所以一律看
// 兩下真正的間隔再決定該停在哪裡；固定間隔 200、290、350 在 tests/back-burst.test.ts。
for (const screen of ['stroke', 'quiz', 'story'] as const) {
  for (const gap of [40, 100, 350]) {
    test(`${screen} 同座標返回連按 ${gap}ms`, async ({ page }) => {
      const back = await enter(page, screen);
      const rect = (await back.boundingBox())!;
      const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
      await page.mouse.click(x, y);
      await page.waitForTimeout(gap);
      await page.mouse.click(x, y);
      await page.waitForTimeout(500);
      const clicks = await page.evaluate(() => window.burstClickLog.slice(-2));
      console.log('trusted mouse click timing:', clicks.map(({ label, at, hash, trusted }) => ({ label, at, hash, trusted })));
      expect(clicks).toHaveLength(2);
      const burst = clicks[1].at - clicks[0].at < BACK_BURST_MS;
      await expect(page).toHaveURL(burst ? map : home);
      if (burst) {
        await page.getByRole('button', {name:'回首頁',exact:true}).click();
        await expect(page).toHaveURL(home);
      }
    });
  }
}
for (const gap of [40, 100, 450]) {
  test(`瀏覽器返回（手機返回鍵、左緣滑也走這條）連退 ${gap}ms`, async ({ page }) => {
    await enter(page, 'stroke');
    await page.evaluate(() => { window.burstPopLog = []; });
    await page.evaluate(ms => { history.back(); setTimeout(() => history.back(), ms); }, gap);
    await page.waitForTimeout(gap + 700);
    const pops = await page.evaluate(() => window.burstPopLog);
    console.log('browser back timing:', pops);
    const atMap = pops.findIndex(pop => /^#\/lesson\/k1-01$/.test(pop.hash));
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
    await expect(page.locator('[data-testid=lesson-card][data-lesson=k1-01]')).toBeVisible();
  });
}
test('真 Chromium 觸控100ms連按筆順返回只回地圖', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'CDP touch is Chromium only');
  const back = await enter(page, 'stroke');
  const rect = (await back.boundingBox())!;
  const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
  const cdp = await context.newCDPSession(page);
  const tap = async () => {
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  await tap();
  await page.waitForTimeout(100);
  await tap();
  await page.waitForTimeout(500);
  const taps = await page.evaluate(() => window.burstClickLog.slice(-2));
  console.log('trusted touch click timing:', taps);
  expect(taps).toHaveLength(2);
  await expect(page).toHaveURL(taps[1].at - taps[0].at < BACK_BURST_MS ? map : home);
});
