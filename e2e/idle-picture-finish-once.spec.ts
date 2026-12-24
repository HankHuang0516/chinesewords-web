import { expect, test, type Page } from '@playwright/test';

const lesson = 'bpmf-01';
const progressKey = 'bpmf-progress';
async function openQuiz(page: Page) {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('dot-picture-seed')) return;
    sessionStorage.setItem('dot-picture-seed', '1');
    localStorage.setItem('bpmf-voice-note-seen', '1');
    localStorage.setItem('bpmf-progress', JSON.stringify({
      version:1,totalSeconds:0,chars:{'bpmf-01':Object.fromEntries(['ㄅ','ㄆ','ㄇ'].map(c=>[c,{learnedAt:'2026-12-18T00:00:00Z',writeCount:1,mistakes:0}]))},
      quizStars:{'bpmf-01':[3]},quizMistakes:[],storyRead:{},
    }));
  });
  await page.goto('./#/lesson/'+lesson);
  await page.getByTestId('picquiz-station').first().click();
  await expect(page.getByTestId('btn-picquiz-next')).toBeDisabled();
}
async function correct(page:Page) {
  return page.evaluate(()=>{
    const symbol=document.querySelector('.picquiz-symbol')?.textContent?.trim();
    if(symbol)return symbol;
    const map:Record<string,string>={'爸爸':'ㄅ','蘋果':'ㄆ','媽媽':'ㄇ'};
    return map[document.querySelector('.picquiz-word')?.textContent?.trim()??''];
  });
}
const button=(page:Page,char:string)=>page.getByTestId('picquiz-option').and(page.locator(`[data-char="${char}"]`));
const saved=async(page:Page)=>page.evaluate(key=>{
  const p=JSON.parse(localStorage.getItem(key)??'{}');
  return {stars:p.quizStars?.['bpmf-01']?.[10]??0,mistakes:(p.quizMistakes??[]).filter((m:any)=>m.lessonId==='bpmf-01'&&m.quizIndex===10)};
},progressKey);

async function finishRound(page:Page,double=false) {
  const next=page.getByTestId('btn-picquiz-next');
  const first=await correct(page);
  await page.getByTestId('picquiz-option').and(page.locator(`[data-char]:not([data-char="${first}"])`)).first().click();
  for(let i=0;i<6;i++){
    await button(page,await correct(page)).click();
    await expect(next).toBeEnabled();
    if(i===5&&double) await next.evaluate((el:HTMLButtonElement)=>{el.click();el.click();});
    else await next.click();
  }
  await expect(page.getByTestId('picquiz-finished')).toBeVisible();
  await expect(page.getByTestId('picquiz-stars')).toHaveAttribute('data-stars','2');
}
async function parentRows(page:Page) {
  await page.getByTestId('btn-back-map').click();
  await page.reload();
  await page.getByRole('button',{name:'回首頁'}).click();
  const gate=page.getByTestId('btn-parent');
  await gate.scrollIntoViewIfNeeded();
  await gate.hover();
  await page.mouse.down();
  await expect(page.getByRole('heading',{name:/家長頁/})).toBeVisible();
  await page.mouse.up();
  return page.locator('[data-testid="parent-lesson"][data-lesson="bpmf-01"]').getByTestId('parent-picture-mistake');
}
async function verifyFinishOnce(page:Page,double:boolean) {
  await openQuiz(page);
  await finishRound(page,double);
  const result=await saved(page);
  console.log('double',double,'stars',result.stars,'mistakes',result.mistakes.length);
  expect(result.stars).toBe(2);
  expect.soft(result.mistakes).toHaveLength(1);
  const rows=await parentRows(page);
  console.log('parent rows',await rows.count());
  if(process.env.QA_SHOTS) await rows.first().locator('..').locator('..').screenshot({path:`${process.env.QA_SHOTS}/picture-finish-${double}-${page.viewportSize()?.width}.png`});
  await expect(rows).toHaveCount(1);
  expect(await saved(page)).toEqual(result);
}
test('圖卡最後一題完成單按一次：一筆真實錯題只可存一次',async({page})=>verifyFinishOnce(page,false));
// qa-playbook issue #169: https://github.com/HankHuang0516/qa-playbook/issues/169
test.skip('圖卡最後一題完成連按兩次：一筆真實錯題只可存一次',async({page})=>verifyFinishOnce(page,true));

test('圖卡真正重玩兩輪各錯一次，兩個真實紀錄都必須保留',async({page})=>{
  await openQuiz(page);
  await finishRound(page);
  expect((await saved(page)).mistakes).toHaveLength(1);
  await page.getByTestId('btn-picquiz-retry').click();
  await expect(page.getByTestId('btn-picquiz-next')).toBeDisabled();
  await finishRound(page);
  const result=await saved(page);
  expect(result.stars).toBe(2);
  expect(result.mistakes).toHaveLength(2);
  const rows=await parentRows(page);
  await expect(rows).toHaveCount(2);
  expect(await saved(page)).toEqual(result);
  console.log('two actual rounds -> 2 real mistakes');
});

// qa-playbook issue #169: https://github.com/HankHuang0516/qa-playbook/issues/169
test.skip('已選對圖卡後同輪重疊的另一個選項不再計錯，整輪全對仍三星',async({page})=>{
  await openQuiz(page);
  const first=await correct(page);
  await page.locator('.picquiz-options').evaluate((root,c)=>{
    const opts=Array.from(root.querySelectorAll<HTMLButtonElement>('button[data-char]'));
    opts.find(b=>b.dataset.char===c)!.click();
    opts.find(b=>b.dataset.char!==c)!.click();
  },first);
  const next=page.getByTestId('btn-picquiz-next');
  await expect(next).toBeEnabled();
  await next.click();
  for(let i=1;i<6;i++){
    await button(page,await correct(page)).click();
    await expect(next).toBeEnabled();
    await next.click();
  }
  await expect(page.getByTestId('picquiz-finished')).toBeVisible();
  const result=await saved(page);
  console.log('correct-first overlapped late wrong -> stars',result.stars,'mistakes',result.mistakes.length);
  await expect.soft(page.getByTestId('picquiz-stars')).toHaveAttribute('data-stars','3');
  expect.soft(result.stars).toBe(3);
  expect(result.mistakes).toHaveLength(0);
});
