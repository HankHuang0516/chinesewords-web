import { expect, test, type Page } from '@playwright/test';

const lesson = 'bpmf-01';
const symbols = ['ㄅ','ㄆ','ㄇ'];
const quiz = 10;
async function seed(page: Page, baseURL: string | undefined, pictureStars = 3) {
  const url = new URL('qa41-replay-fixture', baseURL).href;
  await page.route(url, route => route.fulfill({contentType:'text/html',body:'<!doctype html><title>QA</title>'}));
  await page.goto(url);
  await page.evaluate(({lesson,symbols,pictureStars}) => localStorage.setItem('bpmf-progress',JSON.stringify({
    version:1, totalSeconds:0, chars:{[lesson]:Object.fromEntries(symbols.map(c=>[c,{learnedAt:'2026-12-18T00:00:00Z',writeCount:1,mistakes:0}]))},
    quizStars:{[lesson]:[3,0,0,0,0,0,0,0,0,0,pictureStars]}, quizMistakes:[],storyRead:{},
  })), {lesson,symbols,pictureStars});
  await page.goto('./#/lesson/'+lesson);
}
function answer(page:Page,c:string) {
  return page.getByTestId('picquiz-option').and(page.locator('[data-char="'+c+'"]'));
}
// 題序經 questionSequence 重排（#905），讀題面找正解，不假設順序、不多記錯題。
async function correctChar(page:Page) {
  return page.evaluate(() => {
    const wordToChar: Record<string,string> = {'爸爸':'ㄅ','蘋果':'ㄆ','媽媽':'ㄇ'};
    const sym = document.querySelector('.picquiz-symbol')?.textContent?.trim();
    if (sym) return sym;
    const word = document.querySelector('.picquiz-word')?.textContent?.trim() ?? '';
    return wordToChar[word];
  });
}
async function answerCurrent(page:Page, tap=false) {
  const c = await correctChar(page);
  if (tap) await answer(page,c).tap(); else await answer(page,c).click();
}
async function saved(page:Page) {
  return page.evaluate(({lesson,quiz})=>{
    const p=JSON.parse(localStorage.getItem('bpmf-progress')||'{}');
    return {stars:p.quizStars?.[lesson]?.[quiz]??0, normalStars:p.quizStars?.[lesson]?.[0]??0, misses:(p.quizMistakes??[]).filter((m:{lessonId:string;quizIndex:number})=>m.lessonId===lesson&&m.quizIndex===quiz).length};
  },{lesson,quiz});
}
// #1002：第1課有下一課；計分回歸要回本課地圖，用標頭返回，不等只在整套最後一課出現的底部返回。
async function returnCompleted(page:Page,resultStars:number,tap=false) {
  await expect(page.getByTestId('picquiz-finished')).toBeVisible();
  await expect(page.getByTestId('picquiz-stars')).toHaveAttribute('aria-label', `得到 ${resultStars} 顆星`);
  await expect(page.getByTestId('btn-next-level')).toHaveText(/下一關/);
  await expect(page.getByTestId('btn-back-map')).toHaveCount(0);
  const back=page.getByTestId('btn-picquiz-back');
  if(tap) await back.tap(); else await back.click();
  await expect(page).toHaveURL(/#\/lesson\/bpmf-01$/);
}
test('圖卡複習較低分的重玩保留原有三星，仍記錄本輪錯題',async({page,baseURL},info)=>{
  await seed(page,baseURL);
  await page.getByTestId('picquiz-station').first().click();
  const next=page.getByTestId('btn-picquiz-next');
  await expect(next).toBeDisabled();
  const firstCorrect=await correctChar(page);
  const wrong=page.getByTestId('picquiz-option').and(page.locator(`[data-char]:not([data-char="${firstCorrect}"])`)).first();
  await wrong.click();
  await expect(next).toBeDisabled();
  if(process.env.QA_SHOTS)await page.screenshot({path:process.env.QA_SHOTS+'/bpmf-replay-wrong-'+info.project.name+'.jpg',type:'jpeg',quality:76});
  for (let q=0;q<symbols.length*2;q++){
    await answerCurrent(page);
    await expect(next).toBeEnabled();
    await next.click();
  }
  await returnCompleted(page,2);
  await expect(page.locator('.clay-map-stars')).toHaveAttribute('aria-label','本課已得 6 顆星');
  await page.reload();
  await expect(page.locator('.clay-map-stars')).toHaveAttribute('aria-label','本課已得 6 顆星');
  expect(await saved(page)).toEqual({stars:3,normalStars:3,misses:1});
});
test('圖卡重玩半途返回不扣星也不存錯題，下一輪從第 1 題開始',async({page,baseURL})=>{
  await seed(page,baseURL);
  await page.getByTestId('picquiz-station').first().click();
  const firstCorrect = await correctChar(page);
  await page.getByTestId('picquiz-option').and(page.locator(`[data-char]:not([data-char="${firstCorrect}"])`)).first().click();
  await answerCurrent(page);
  await page.getByTestId('btn-picquiz-next').click();
  await expect(page.locator('.picture-quiz .flow-dots')).toHaveText('2 / 6');
  await page.getByTestId('btn-picquiz-back').click();
  await expect(page.locator('.clay-map-stars')).toHaveAttribute('aria-label','本課已得 6 顆星');
  await page.reload();
  expect(await saved(page)).toEqual({stars:3,normalStars:3,misses:0});
  await page.getByTestId('picquiz-station').first().click();
  await expect(page.locator('.picture-quiz .flow-dots')).toHaveText('1 / 6');
});

for (const [wrongAttempts, expectedStars] of [[2, 2], [3, 1]] as const) {
  test(`圖卡首次完成：錯 ${wrongAttempts} 次存 ${expectedStars} 星，保留一般測驗三星`, async ({ page, baseURL }) => {
    await page.addInitScript(() => {
      window.speechSynthesis.speak = () => {};
      HTMLMediaElement.prototype.play = async () => {};
    });
    await seed(page, baseURL, 0);
    await page.getByTestId('picquiz-station').first().tap();
    const next = page.getByTestId('btn-picquiz-next');
    const firstCorrect = await correctChar(page);
    const wrong = page.getByTestId('picquiz-option').and(page.locator(`[data-char]:not([data-char="${firstCorrect}"])`)).first();
    for (let i = 0; i < wrongAttempts; i++) {
      await wrong.tap();
      await expect(next).toBeDisabled();
    }
    for (let q = 0; q < symbols.length * 2; q++) {
      {
        await answerCurrent(page, true);
        await expect(next).toBeEnabled();
        await next.tap();
      }
    }
    await returnCompleted(page,expectedStars,true);
    const mapStars = page.locator('.clay-map-stars');
    await expect(mapStars).toHaveAttribute('aria-label', `本課已得 ${expectedStars + 3} 顆星`);
    await page.reload();
    await expect(mapStars).toHaveAttribute('aria-label', `本課已得 ${expectedStars + 3} 顆星`);
    expect(await saved(page)).toEqual({ stars: expectedStars, normalStars:3, misses: wrongAttempts });
  });
}
