import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';

const character=(JSON.parse(readFileSync('public/content/k1-00.json','utf8')) as Lesson).chars.find(c=>c.char==='三')!;
async function openWriting(page: Page){
  await page.goto('./#/lesson/k1-00/char/'+encodeURIComponent(character.char)+'/stroke');
  await page.getByTestId('btn-rewrite').click();
  await expect(page.getByTestId('writer-box')).toHaveAttribute('data-phase','quiz');
  const glyph=page.locator('.writer-host svg');
  await expect.poll(async()=>glyph.evaluate(el=>Math.abs((el as SVGSVGElement).width.baseVal.value-el.parentElement!.clientWidth))).toBeLessThanOrEqual(1);
}
async function stroke(page:Page,index:number,kind:'normal'|'cancel'|'tap'|'wrong'|'wrong-cancel'='normal'){
  // Use native touch event shapes for WebKit as well as Chromium; the separate
  // private browser reproduction exercises actual CDP touch cancellation.
  const points=character.hanziWriter.medians[index];
  await page.locator('.writer-host svg').evaluate((el,{points,kind})=>{
    const box=el.getBoundingClientRect(),scale=(box.width-24)/1024;
    const steps=points.map(([x,y])=>({identifier:1,clientX:box.x+12+x*scale,clientY:box.y+12+(900-y)*scale,target:el}));
    if(kind.startsWith('wrong'))steps.reverse();
    const send=(type:string,p:typeof steps[number])=>{
      const event=new Event(type,{bubbles:true,cancelable:true});
      Object.defineProperties(event,{touches:{value:type==='touchend'||type==='touchcancel'?[]:[p]},changedTouches:{value:[p]}});
      el.dispatchEvent(event);
    };
    send('touchstart',steps[0]);
    if(kind!=='tap')for(const p of steps.slice(1))send('touchmove',p);
    send(kind.endsWith('cancel')?'touchcancel':'touchend',steps[steps.length-1]);
  },{points,kind});
  await page.waitForTimeout(150);
}
const progress=(page:Page)=>page.evaluate(()=>JSON.parse(localStorage.getItem('chinesewords-progress')??'{}').chars?.['k1-00']?.['三']??{writeCount:0,mistakes:0});
async function assertIncomplete(page:Page){
  await expect(page.getByTestId('writer-box')).toHaveAttribute('data-phase','quiz');
  await expect(page.getByTestId('btn-next')).toBeDisabled();
  expect((await progress(page)).writeCount).toBe(0);
}
async function assertFinished(page:Page,mistakes=0){
  await expect(page.getByTestId('writer-box')).toHaveAttribute('data-phase','done');
  await expect(page.getByTestId('btn-next')).toBeEnabled();
  expect(await progress(page)).toMatchObject({writeCount:1,mistakes});
}
for(const index of [0,1,2]){
  test(`取消第${index+1}筆後輕點不完成，重寫不增加錯筆，保留已完成筆`,async({page})=>{
    await openWriting(page);
    for(let i=0;i<3;i++){
      if(i===index){
        await stroke(page,i,'cancel');
        await assertIncomplete(page);
        await stroke(page,i,'tap');
        await assertIncomplete(page);
        expect(await page.getByTestId('stroke-mistake-hint').count()).toBe(0);
      }
      await stroke(page,i);
    }
    await assertFinished(page);
  });
}
test('反方向的取消筆不計錯，立即重寫可完成',async({page})=>{
  await openWriting(page);
  await stroke(page,0,'wrong-cancel');
  await stroke(page,0,'tap');
  await assertIncomplete(page);
  expect(await page.getByTestId('stroke-mistake-hint').count()).toBe(0);
  for(let i=0;i<3;i++)await stroke(page,i);
  await assertFinished(page);
});
test('取消第一筆不得歸零先前真實錯筆',async({page})=>{
  await openWriting(page);
  await stroke(page,0,'wrong');
  expect(await page.getByTestId('stroke-mistake-hint').count()).toBe(1);
  await stroke(page,0,'cancel');
  await stroke(page,0,'tap');
  await assertIncomplete(page);
  for(let i=0;i<3;i++)await stroke(page,i);
  await assertFinished(page,1);
});
test('普通觸控三筆不經取消仍只寫入一次進度',async({page})=>{
  await openWriting(page);
  for(let i=0;i<3;i++)await stroke(page,i);
  await assertFinished(page);
});
