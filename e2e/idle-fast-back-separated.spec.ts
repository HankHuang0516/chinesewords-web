import { expect, test, type Page } from '@playwright/test';
import { unlockStoriesForTest } from './story-progress-fixture';

const map = /#\/lesson\/k1-01$/;
const home = /#\/$/;
async function enter(page: Page, screen: 'stroke' | 'quiz' | 'story') {
  await page.addInitScript(() => localStorage.setItem('chinesewords-voice-note-seen', '1'));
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
      await expect(page).toHaveURL(gap < 180 ? map : home);
      if (gap < 180) {
        await page.getByRole('button', {name:'回首頁',exact:true}).click();
        await expect(page).toHaveURL(home);
      }
    });
  }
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
  await expect(page).toHaveURL(map);
});
