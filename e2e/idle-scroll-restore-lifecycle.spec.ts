import { expect, test, type Page } from '@playwright/test';

async function openReturn(page:Page){
  await page.addInitScript(()=>{
    localStorage.setItem('chinesewords-voice-note-seen','1');
    localStorage.setItem('chinesewords-settings', JSON.stringify({version:1,voice:false}));
    const exact=window.scrollTo.bind(window);
    const records:{hash:string,y:number}[]=[];
    Object.assign(window,{qaScrollRecords:records});
    window.scrollTo=((x:number|ScrollToOptions,y?:number)=>{
      const target=typeof x==='number'?y??0:x.top??0;
      records.push({hash:location.hash,y:target});
      if(typeof x==='number')exact(x,y??0);else exact(x);
    }) as typeof window.scrollTo;
  });
  await page.goto('./#/');
  const card=page.locator('[data-testid="lesson-card"][data-lesson="k1b-03"]');
  await card.scrollIntoViewIfNeeded();
  const initial=await page.evaluate(()=>scrollY);
  expect(initial).toBeGreaterThan(100);
  await card.click();
  await expect(page).toHaveURL(/#\/lesson\/k1b-03$/);
  // Simulate a temporarily short returning page (e.g. layout still loading),
  // not a modification of the navigation code. The scroll target cannot fit.
  const style=await page.addStyleTag({content:'main.screen.home {height:100px!important;min-height:0!important;max-height:100px!important;overflow:hidden!important;}'});
  await page.getByRole('button',{name:'回首頁',exact:true}).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBeLessThan(initial-5);
  await expect.poll(()=>page.evaluate(()=>((window as any).qaScrollRecords as {hash:string,y:number}[]).some(x=>x.hash==='#/'&&x.y>100))).toBe(true);
  return {style,initial};
}

test('返回頁面尚未長高，立即進關於不被舊捲動重試拉走',async({page}, info)=>{
  const {initial}=await openReturn(page);
  await page.getByTestId('btn-about').evaluate((el:HTMLElement)=>el.click());
  await expect(page).toHaveURL(/#\/about$/);
  await page.waitForTimeout(250);
  const result=await page.evaluate(()=>({offset:scrollY,stale:((window as any).qaScrollRecords as {hash:string,y:number}[]).filter(x=>x.hash==='#/about'&&x.y>100)}));
  console.log(`initial=${initial} about scroll=${result.offset} stale=${JSON.stringify(result.stale)}`);
  if(process.env.QA_SHOTS)await page.screenshot({path:`${process.env.QA_SHOTS}/about-${info.project.name}.png`});
  expect(result.stale).toEqual([]);
  expect(result.offset).toBeLessThanOrEqual(1);
});

test('同一返回頁面恢復高度後仍會回復原位置',async({page})=>{
  const {style,initial}=await openReturn(page);
  await style.evaluate(el=>(el as Element).remove());
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(initial);
});

test('返回頁載入期間手動捲動，內容變高後不被重試拉走',async({page},info)=>{
  const {style,initial}=await openReturn(page);
  // Genuine wheel input while the return is clamped. The user wants the top
  // instead of the historical position; late content must not override it.
  await page.evaluate(()=>window.addEventListener('wheel',()=>{
    (window as any).qaWheelSeen=true;
  },{once:true,capture:true}));
  await page.mouse.move(100,100);
  await page.mouse.wheel(0,-300);
  await expect.poll(()=>page.evaluate(()=>(window as any).qaWheelSeen)).toBe(true);
  await style.evaluate(el=>(el as Element).remove());
  await page.waitForTimeout(350);
  const y=await page.evaluate(()=>scrollY);
  console.log(`initial=${initial} after wheel and layout growth=${y}`);
  if(process.env.QA_SHOTS)await page.screenshot({path:`${process.env.QA_SHOTS}/manual-${info.project.name}.png`});
  expect(y).toBeLessThan(initial-5);
});
