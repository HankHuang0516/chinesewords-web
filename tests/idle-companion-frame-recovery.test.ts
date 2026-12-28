import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';

let dom: JSDOM | undefined, root: Root | undefined;
const frameData = readFileSync('public/companions-ai/xiaocheng/idle.webp.b64','utf8').trim();
const ok = () => ({ ok:true, text:async()=>frameData });
type Failure = 'network'|'http'|'text';
async function setup(path: string, failure?: Failure) {
  vi.resetModules();
  dom = new JSDOM('<div id="root"></div>',{url:'https://example.test/',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
  for(const k of ['window','document','navigator','HTMLElement','Element','Event']) vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  Object.defineProperty(dom.window,'matchMedia',{value:()=>({matches:true}),configurable:true});
  let failures = failure ? 1 : 0;
  const request=vi.fn(async(url:string)=>{
    if(url.includes(path) && failures-->0){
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
    await act(async()=>root!.render(React.createElement(React.Fragment,null,...Array.from({length:copies},(_,i)=>React.createElement(CompanionFigure,{key:i,role:"xiaocheng",action})))));
  }
  return {count,mount};
}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.unstubAllGlobals();root=undefined;dom=undefined});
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
