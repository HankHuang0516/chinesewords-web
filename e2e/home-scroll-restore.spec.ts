import { expect, test } from '@playwright/test';
test('觸控點課卡後回首頁，捲動位置不再跳動', async ({page}, info) => {
  await page.addInitScript(() => {
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    localStorage.setItem('chinesewords-settings', JSON.stringify({version:1,voice:false}));
    document.addEventListener('click', event => {
      const card=(event.target as HTMLElement).closest('[data-testid=lesson-card]');
      if(card) sessionStorage.setItem('qa40-tapY',String(scrollY));
    }, true);
  });
  await page.goto('./#/');
  const card=page.locator('[data-testid=lesson-card][data-lesson=k1b-03]');
  await card.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
  await expect(card).toBeInViewport({ratio:1});
  const start=await page.evaluate(()=>scrollY);
  expect(start).toBeGreaterThan(100);
  const rect=await card.boundingBox();
  expect(rect).not.toBeNull();
  const x=rect!.x+rect!.width/2,y=rect!.y+rect!.height/2;
  await page.touchscreen.tap(x,y);
  await expect(page).toHaveURL(/#\/lesson\/k1b-03$/);
  const touched=await page.evaluate(()=>Number(sessionStorage.getItem('qa40-tapY')));
  expect(Math.abs(start-touched)).toBeLessThanOrEqual(1);
  await page.getByRole('button',{name:'回首頁',exact:true}).click();
  await expect(page).toHaveURL(/#\/$/);
  // Sample across several frames after the route has rendered: the
  // regression returned the correct offset briefly and then jumped.
  const offsets = await page.evaluate(async () => {
    const values: number[] = [];
    for (const delay of [0, 80, 80, 80]) {
      if (delay) await new Promise<void>(resolve => setTimeout(resolve, delay));
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      values.push(scrollY);
    }
    return values;
  });
  console.log(info.project.name, 'scroll before/at tap/restored:', start, touched, offsets.join(', '));
  if (process.env.QA_SHOTS) await page.screenshot({path:`${process.env.QA_SHOTS}/home-scroll-${info.project.name}.jpg`,type:'jpeg',quality:78});
  expect(Math.max(...offsets.map(offset => Math.abs(offset - touched)))).toBeLessThanOrEqual(1);
  await expect(card).toBeInViewport({ratio:1});
});
