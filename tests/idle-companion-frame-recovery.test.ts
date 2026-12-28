import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';

let dom: JSDOM | undefined, root: Root | undefined;
const frameData = readFileSync('public/companions-ai/xiaocheng/idle.webp.b64','utf8').trim();
type ImageResponse = { ok: boolean; text: () => Promise<string>; status?: number };
const ok = (): ImageResponse => ({ ok:true, text:async()=>frameData });
type Failure = 'network'|'http'|'text'|'decode-html'|'decode-truncated'|'headers-stall'|'body-stall';
async function setup(path: string, failure?: Failure) {
  vi.resetModules();
  dom = new JSDOM('<div id="root"></div>',{url:'https://example.test/',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
  for(const k of ['window','document','navigator','HTMLElement','Element','Event']) vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  Object.defineProperty(dom.window,'matchMedia',{value:()=>({matches:true}),configurable:true});
  let failures = failure ? 1 : 0;
  let late: (()=>void)|undefined; let firstSignal: AbortSignal|undefined;
  const request=vi.fn(async(url:string,opts?:RequestInit)=>{
    if(url.includes(path) && failures-->0){
      firstSignal=opts?.signal??undefined;
      if(failure==='headers-stall')return new Promise<ImageResponse>(r=>{late=()=>r({ok:true,text:async()=>'<html>late</html>'});});
      if(failure==='body-stall')return {ok:true,text:()=>new Promise<string>(r=>{late=()=>r('<html>late</html>');})};
      if(failure==='decode-html')return {ok:true,text:async()=>'<html>temporary</html>'};
      if(failure==='decode-truncated')return {ok:true,text:async()=>frameData.slice(0,24)};
      if(failure==='network')throw Error('offline');
      if(failure==='http')return {ok:false,status:503,text:async()=>''};
      return {ok:true,text:async():Promise<string>=>{throw Error('body read failed')}};
    }
    return ok();
  });
  vi.stubGlobal('fetch',request);
  const {CompanionFigure}=await import('../src/components/CompanionStage');
  root=createRoot(document.getElementById('root')!);
  const count=()=>request.mock.calls.filter(([u])=>u.includes(path)).length;
  async function mount(action:Parameters<typeof CompanionFigure>[0]['action'],copies=1){
    await act(async()=>root!.render(null));
    await update(action,copies);
  }
  async function update(action:Parameters<typeof CompanionFigure>[0]['action'],copies=1){
    await act(async()=>root!.render(React.createElement(React.Fragment,null,...Array.from({length:copies},(_,i)=>React.createElement(CompanionFigure,{key:i,role:"xiaocheng",action})))));
  }
  return {count,mount,update, late:()=>late?.(), firstSignal:()=>firstSignal};
}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.useRealTimers();vi.unstubAllGlobals();root=undefined;dom=undefined});
const images=()=>document.querySelectorAll('.ai-sprite-img').length;
const decor=()=>document.querySelectorAll('img.ai-decor').length;
for(const failure of ['network','http','text'] as const){
 test(`國小角色姿勢 ${failure} 暫時失敗，重新進入時可重新取得並顯示`,async()=>{
  const c=await setup('/xiaocheng/wave.webp.b64',failure);await c.mount('wave');expect(images()).toBe(0);expect(c.count()).toBe(1);
  await c.mount('wave');expect(c.count()).toBe(2);expect(images()).toBe(1);
  await c.mount('wave');expect(c.count()).toBe(2);expect(images()).toBe(1);
 });
}
for(const failure of ['network','http','text'] as const){
 test(`國小角色裝飾 ${failure} 暫時失敗，重新進入時兩側圖片一起恢復`,async()=>{
  const c=await setup('/decor/sparkle.webp.b64',failure);await c.mount('celebrate');expect(decor()).toBe(0);expect(c.count()).toBe(1);
  await c.mount('celebrate');expect(c.count()).toBe(2);expect(decor()).toBe(2);
  await c.mount('celebrate');expect(c.count()).toBe(2);expect(decor()).toBe(2);
 });
}
test('正常同姿勢兩個消費端共用請求，重掛沿用成功圖',async()=>{
 const c=await setup('/xiaocheng/wave.webp.b64');await c.mount('wave',2);expect(images()).toBe(2);expect(c.count()).toBe(1);
 await c.mount('wave',2);expect(images()).toBe(2);expect(c.count()).toBe(1);
});
test('正常兩側裝飾共用請求，重掛沿用成功圖',async()=>{
 const c=await setup('/decor/sparkle.webp.b64');await c.mount('celebrate');expect(decor()).toBe(2);expect(c.count()).toBe(1);
 await c.mount('celebrate');expect(decor()).toBe(2);expect(c.count()).toBe(1);
});

const failImage=async(img:Element)=>{await act(async()=>img.dispatchEvent(new Event('error')));};
for(const failure of ['decode-html','decode-truncated'] as const){
 test(`國小角色姿勢 ${failure} 解碼失敗隱藏壞圖，重進恢復且保留成功快取`,async()=>{
  const c=await setup('/xiaocheng/wave.webp.b64',failure);await c.mount('wave');
  await failImage(document.querySelector('.ai-sprite-img')!);
  expect(images()).toBe(0);expect(c.count()).toBe(1);
  await c.mount('wave');expect(c.count()).toBe(2);expect(images()).toBe(1);
  await c.mount('wave');expect(c.count()).toBe(2);expect(images()).toBe(1);
 });
 test(`國小角色裝飾 ${failure} 解碼失敗隱藏壞圖，重進兩側恢復`,async()=>{
  const c=await setup('/decor/sparkle.webp.b64',failure);await c.mount('celebrate');
  for(const img of document.querySelectorAll('img.ai-decor'))await failImage(img);
  expect(decor()).toBe(0);expect(c.count()).toBe(1);
  await c.mount('celebrate');expect(c.count()).toBe(2);expect(decor()).toBe(2);
  await c.mount('celebrate');expect(c.count()).toBe(2);expect(decor()).toBe(2);
 });
}

for(const [path,action,selector,perCopy] of [
 ['/xiaocheng/wave.webp.b64','wave','.ai-sprite-img',1],
 ['/decor/sparkle.webp.b64','celebrate','img.ai-decor',2],
] as const){
 test(`國小角色 ${action} 舊解碼錯誤不清掉新成功快取`,async()=>{
  const c=await setup(path,'decode-html');await c.mount(action,2);
  const legacy=[...document.querySelectorAll(selector)];expect(legacy.length).toBe(2*perCopy);
  await failImage(legacy[0]);expect(document.querySelectorAll(selector).length).toBe(2*perCopy-1);
  await c.update(action,3);expect(c.count()).toBe(2);
  for(const img of legacy.slice(1))await failImage(img);
  expect(document.querySelectorAll(selector).length).toBe(perCopy);
  await c.mount(action,3);expect(c.count()).toBe(2);expect(document.querySelectorAll(selector).length).toBe(3*perCopy);
 });
}

for(const [path,action,selector,perCopy] of [
 ['/xiaocheng/wave.webp.b64','wave','.ai-sprite-img',1],
 ['/decor/sparkle.webp.b64','celebrate','img.ai-decor',2],
] as const){
 for(const failure of ['headers-stall','body-stall'] as const){
  test(`國小角色 ${action} ${failure} 期限取消後重掛可取得，晚到不得覆寫`,async()=>{
   vi.useFakeTimers();
   const c=await setup(path,failure);
   await c.mount(action,2);
   expect(c.count()).toBe(1);expect(document.querySelectorAll(selector).length).toBe(0);
   await act(async()=>{await vi.advanceTimersByTimeAsync(14_999);});
   expect(c.firstSignal()?.aborted??false).toBe(false);
   await act(async()=>{await vi.advanceTimersByTimeAsync(1);});
   await c.mount(action,2);
   expect(c.count()).toBe(2);
   expect(c.firstSignal()?.aborted).toBe(true);
   expect(document.querySelectorAll(selector).length).toBe(2*perCopy);
   await act(async()=>c.late());
   await c.mount(action,2);
   expect(c.count()).toBe(2);
   expect([...document.querySelectorAll<HTMLImageElement>(selector)].every(img=>img.src==='data:image/webp;base64,'+frameData)).toBe(true);
   expect(vi.getTimerCount()).toBe(0);
  });
 }
}
