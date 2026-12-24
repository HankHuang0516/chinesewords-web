import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';

const data=(JSON.parse(readFileSync('public/content/k1-00.json','utf8')) as Lesson).chars.find(c=>c.char==='三')!;
async function open(page:Page){
  await page.goto('./#/lesson/k1-00/char/'+encodeURIComponent(data.char)+'/stroke');
  await page.getByTestId('btn-rewrite').click();
  await expect(page.getByTestId('writer-box')).toHaveAttribute('data-phase','quiz');
  const glyph=page.locator('.writer-host svg');
  await expect.poll(()=>glyph.evaluate(el=>Math.abs((el as SVGSVGElement).width.baseVal.value-el.parentElement!.clientWidth))).toBeLessThanOrEqual(1);
}
const progress=(page:Page)=>page.evaluate(()=>JSON.parse(localStorage.getItem('chinesewords-progress')??'{}').chars?.['k1-00']?.['三']??{writeCount:0,mistakes:0});
async function incomplete(page:Page){
  await expect(page.getByTestId('writer-box')).toHaveAttribute('data-phase','quiz');
  await expect(page.getByTestId('btn-next')).toBeDisabled();
  expect((await progress(page)).writeCount).toBe(0);
}
async function complete(page:Page){
  await expect(page.getByTestId('writer-box')).toHaveAttribute('data-phase','done');
  await expect(page.getByTestId('btn-next')).toBeEnabled();
  expect(await progress(page)).toMatchObject({writeCount:1,mistakes:0});
}
async function input(page:Page,index:number,kind:'normal'|'hold'|'secondary-on'|'secondary-off'|'secondary-end'|'all-end'|'multi-start'){
  await page.locator('.writer-host svg').evaluate((el,{points,kind})=>{
    const b=el.getBoundingClientRect(),scale=(b.width-24)/1024;
    const ps=points.map(([x,y])=>({identifier:1,clientX:b.x+12+x*scale,clientY:b.y+12+(900-y)*scale,target:el}));
    const last=ps[ps.length-1],second={identifier:2,clientX:b.x+b.width/2,clientY:b.y+b.height/2,target:el};
    const send=(target:Element,type:string,touches:typeof ps,changed:typeof ps)=>{
      const e=new Event(type,{bubbles:true,cancelable:true});
      Object.defineProperties(e,{touches:{value:touches},changedTouches:{value:changed}});
      target.dispatchEvent(e);
    };
    if(kind==='normal'||kind==='hold'){
      send(el,'touchstart',[ps[0]],[ps[0]]);
      for(const p of ps.slice(1))send(el,'touchmove',[p],[p]);
      if(kind==='normal')send(el,'touchend',[],[last]);
    }else if(kind==='secondary-on'||kind==='secondary-off'){
      const target=kind==='secondary-on'?el:document.body;
      send(target,'touchstart',[last,{...second,target}],[{...second,target}]);
    }else if(kind==='secondary-end')send(document.body,'touchend',[last],[second]);
    else if(kind==='all-end')send(el,'touchend',[],[last,second]);
    else if(kind==='multi-start'){
      send(el,'touchstart',[ps[0],second],[ps[0],second]);
      for(const p of ps.slice(1))send(el,'touchmove',[p,second],[p]);
    }
  },{points:data.hanziWriter.medians[index],kind});
  await page.waitForTimeout(150);
}
for(const kind of ['secondary-on','secondary-off','secondary-first-lift'] as const){
  test(`末筆持續接觸時第二接觸 ${kind} 不得誤完成，放開後可重寫`,async({page})=>{
    await open(page);
    await input(page,0,'normal');await input(page,1,'normal');await input(page,2,'hold');
    await incomplete(page);
    await input(page,2,kind==='secondary-off'?'secondary-off':'secondary-on');
    await incomplete(page);
    if(kind==='secondary-first-lift'){await input(page,2,'secondary-end');await incomplete(page);}
    await input(page,2,'all-end');await incomplete(page);
    await input(page,2,'normal');await complete(page);
  });
}
test('同時兩指起筆不能得分；全放開後仍從未完成筆開始',async({page})=>{
  await open(page);await input(page,0,'normal');await input(page,1,'normal');
  await input(page,2,'multi-start');await input(page,2,'all-end');await incomplete(page);
  await input(page,2,'normal');await complete(page);
});
test('多指結束事件只回報部分接觸後，新的一指起筆仍可完成',async({page})=>{
  await open(page);await input(page,0,'normal');await input(page,1,'normal');await input(page,2,'hold');
  await input(page,2,'secondary-on');await input(page,2,'secondary-end');await incomplete(page);
  // A browser may coalesce the final release; the next fresh start reports
  // exactly one contact. Do not keep the old multi-contact lock forever.
  await input(page,2,'normal');await complete(page);
});
test('普通一指書寫不受多指防護影響',async({page})=>{
  await open(page);for(let i=0;i<3;i++)await input(page,i,'normal');await complete(page);
});
