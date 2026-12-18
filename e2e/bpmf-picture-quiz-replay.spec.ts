import { expect, test, type Page } from '@playwright/test';

const lesson = 'bpmf-01';
const symbols = ['ㄅ','ㄆ','ㄇ'];
const quiz = 10;
async function seed(page: Page, baseURL: string | undefined) {
  const url = new URL('qa41-replay-fixture', baseURL).href;
  await page.route(url, route => route.fulfill({contentType:'text/html',body:'<!doctype html><title>QA</title>'}));
  await page.goto(url);
  await page.evaluate(({lesson,symbols}) => localStorage.setItem('bpmf-progress',JSON.stringify({
    version:1, totalSeconds:0, chars:{[lesson]:Object.fromEntries(symbols.map(c=>[c,{learnedAt:'2026-12-18T00:00:00Z',writeCount:1,mistakes:0}]))},
    quizStars:{[lesson]:[3,0,0,0,0,0,0,0,0,0,3]}, quizMistakes:[],storyRead:{},
  })), {lesson,symbols});
  await page.goto('./#/lesson/'+lesson);
}
function answer(page:Page,c:string) {
  return page.getByTestId('picquiz-option').and(page.locator('[data-char="'+c+'"]'));
}
async function saved(page:Page) {
  return page.evaluate(({lesson,quiz})=>{
    const p=JSON.parse(localStorage.getItem('bpmf-progress')||'{}');
    return {stars:p.quizStars?.[lesson]?.[quiz]??0, misses:(p.quizMistakes??[]).filter((m:{lessonId:string;quizIndex:number})=>m.lessonId===lesson&&m.quizIndex===quiz).length};
  },{lesson,quiz});
}
test('圖卡複習較低分的重玩保留原有三星，仍記錄本輪錯題',async({page,baseURL},info)=>{
  await seed(page,baseURL);
  await page.getByTestId('picquiz-station').first().click();
  const next=page.getByTestId('btn-picquiz-next');
  await expect(next).toBeDisabled();
  const wrong=page.getByTestId('picquiz-option').and(page.locator('[data-char]:not([data-char="ㄅ"])')).first();
  await wrong.click();
  await expect(next).toBeDisabled();
  if(process.env.QA_SHOTS)await page.screenshot({path:process.env.QA_SHOTS+'/bpmf-replay-wrong-'+info.project.name+'.jpg',type:'jpeg',quality:76});
  for (const c of symbols) for (let kind=0;kind<2;kind++){
    await answer(page,c).click();
    await expect(next).toBeEnabled();
    await next.click();
  }
  await expect(page.locator('.clay-map-stars')).toHaveAttribute('aria-label','本課已得 6 顆星');
  await page.reload();
  await expect(page.locator('.clay-map-stars')).toHaveAttribute('aria-label','本課已得 6 顆星');
  expect(await saved(page)).toEqual({stars:3,misses:1});
});
test('圖卡重玩半途返回不扣星也不存錯題，下一輪從第 1 題開始',async({page,baseURL})=>{
  await seed(page,baseURL);
  await page.getByTestId('picquiz-station').first().click();
  await page.getByTestId('picquiz-option').and(page.locator('[data-char]:not([data-char="ㄅ"])')).first().click();
  await answer(page,'ㄅ').click();
  await page.getByTestId('btn-picquiz-next').click();
  await expect(page.locator('.picture-quiz .flow-dots')).toHaveText('2 / 6');
  await page.getByTestId('btn-picquiz-back').click();
  await expect(page.locator('.clay-map-stars')).toHaveAttribute('aria-label','本課已得 6 顆星');
  await page.reload();
  expect(await saved(page)).toEqual({stars:3,misses:0});
  await page.getByTestId('picquiz-station').first().click();
  await expect(page.locator('.picture-quiz .flow-dots')).toHaveText('1 / 6');
});
