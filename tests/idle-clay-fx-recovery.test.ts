import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import type { CharData } from '../src/data/types';
vi.mock('../src/speech/say', () => ({ say: vi.fn(), sayFeedback: vi.fn() }));
vi.mock('../src/fx/celebrate', () => ({ celebrate: vi.fn(), centerOf: () => ({x:0,y:0}) }));
let dom: JSDOM | undefined, root: Root | undefined;
const data = { char:'ㄧ', say:'ㄧ', hanziWriter:{medians:[[[100,800],[900,800]]]}} as CharData;
const names=['arrow','xiaoya-face'] as const;
type Sprite=typeof names[number];
type Failure='network'|'http'|'text'|'decode-html'|'decode-truncated'|'headers-stall'|'body-stall';
const b64=Object.fromEntries(names.map(n=>[n,readFileSync(`public/fx-ai/${n}.webp.b64`,'utf8').trim()]));
async function setup(name:Sprite,failure?:Failure){
 vi.resetModules();
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
 for(const k of ['window','document','navigator','location','localStorage','HTMLElement','Element','Event','MouseEvent','requestAnimationFrame','cancelAnimationFrame'])vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
 let fail=Boolean(failure);
 let signal:AbortSignal|undefined; const signals:AbortSignal[]=[]; let release:(()=>void)|undefined;
 type SpriteResponse={ok:boolean;status?:number;text:()=>Promise<string>};
 const requests=vi.fn(async(url:string,opts?:RequestInit)=>{
  if(opts?.signal)signals.push(opts.signal);
  const sprite=names.find(n=>url.includes(`/${n}.webp.b64`))!;
  if(sprite===name&&fail){fail=false;signal=opts?.signal??undefined;
   if(failure==='headers-stall')return new Promise<SpriteResponse>(r=>{release=()=>r({ok:true,text:async()=>'<html>temporary</html>'});});
   if(failure==='body-stall')return {ok:true,text:()=>new Promise<string>(r=>{release=()=>r('<html>temporary</html>');})};
   if(failure==='network')throw Error('temporary offline');
   if(failure==='http')return {ok:false,status:503,text:async()=>''};
   if(failure==='decode-html')return {ok:true,text:async()=>'<html>temporary</html>'};
   if(failure==='decode-truncated')return {ok:true,text:async()=>'UklGRgAAAAA='};
   return {ok:true,text:async():Promise<string>=>{throw Error('temporary body failure')}};
  }
  return {ok:true,text:async()=>b64[sprite]};
 });
 vi.stubGlobal('fetch',requests);
 vi.useFakeTimers({toFake:['setTimeout','clearTimeout','Date','performance','requestAnimationFrame','cancelAnimationFrame']});
 const {ClayWrite}=await import('../src/screens/ClayWrite');
 root=createRoot(document.getElementById('root')!);
 const props={data,onDone:vi.fn(),onMistake:vi.fn(),onCorrectStroke:vi.fn(),onInstruction:vi.fn()};
 async function renderCopies(copies:number){
  await act(async()=>root!.render(React.createElement(React.Fragment,null,...Array.from({length:copies},(_,i)=>React.createElement(ClayWrite,{...props,key:i})))));
 }
 async function mount(copies=1){
  await act(async()=>root!.render(null));
  await renderCopies(copies);
  if(name==='xiaoya-face'){
   for(const svg of Array.from(document.querySelectorAll<SVGSVGElement>('.clay-svg'))){
    vi.spyOn(svg,'getBoundingClientRect').mockReturnValue({x:0,y:0,left:0,right:1024,top:0,bottom:1024,width:1024,height:1024,toJSON:()=>({})});
    const pointer=(type:string,x:number,y:number)=>{
     const event=new dom!.window.MouseEvent(type,{bubbles:true,clientX:x,clientY:y,button:0});
     Object.defineProperties(event,{pointerId:{value:1},isPrimary:{value:true},pointerType:{value:'touch'}});
     act(()=>svg.dispatchEvent(event));
    };
    for(let i=0;i<3;i++){pointer('pointerdown',100,100);pointer('pointermove',400,500);pointer('pointerup',400,500);}
   }
   act(()=>vi.advanceTimersByTime(451));
   expect(Array.from(document.querySelectorAll('.clay-board')).every(b=>b.getAttribute('data-state')==='demo')).toBe(true);
  }
 }
 const count=()=>requests.mock.calls.filter(([url])=>url.includes(`/${name}.webp.b64`)).length;
 const rendered=(sprite:Sprite)=>Array.from(document.querySelectorAll('svg image')).filter(el=>el.getAttribute('href')===`data:image/webp;base64,${b64[sprite]}`).length;
 const broken=()=>Array.from(document.querySelectorAll('svg image')).filter(el=>{const src=el.getAttribute('href')??'';return src.endsWith('<html>temporary</html>')||src.endsWith('UklGRgAAAAA=');});
 const decodeError=(onlyFirst=false)=>act(()=>{for(const img of (onlyFirst?broken().slice(0,1):broken()))img.dispatchEvent(new dom!.window.Event('error'));});
 return {mount,renderCopies,count,rendered,broken,decodeError,signal:()=>signal,signals,release:()=>release?.()};
}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals();root=undefined;dom=undefined});
for(const name of names){
 for(const failure of ['network','http','text'] as const){
  test(`筆順 ${name} ${failure} 暫時失敗後重新進入可還原提示圖片`,async()=>{
   const c=await setup(name,failure);await c.mount();expect(c.count()).toBe(1);expect(c.rendered(name)).toBe(0);
   await c.mount();expect(c.count()).toBe(2);expect(c.rendered(name)).toBe(1);
   await c.mount();expect(c.count()).toBe(2);expect(c.rendered(name)).toBe(1);
  });
 }
 test(`筆順 ${name} 正常併發合併、重掛沿用成功圖片`,async()=>{
  const c=await setup(name);await c.mount(2);expect(c.count()).toBe(1);expect(c.rendered(name)).toBe(2);
  await c.mount(2);expect(c.count()).toBe(1);expect(c.rendered(name)).toBe(2);
 });
}

for(const name of names) {
 for(const failure of ['decode-html','decode-truncated'] as const) {
  test(`筆順 ${name} ${failure} 解碼失敗後重新進入可還原提示圖片`,async()=>{
   const c=await setup(name,failure);await c.mount();expect(c.count()).toBe(1);expect(c.broken()).toHaveLength(1);
   c.decodeError();expect(c.count()).toBe(1);
   await c.mount();expect(c.count()).toBe(2);expect(c.rendered(name)).toBe(1);
   await c.mount();expect(c.count()).toBe(2);expect(c.rendered(name)).toBe(1);expect(c.broken()).toHaveLength(0);
  });
 }
}

test('筆順箭頭舊解碼錯誤不清掉後續成功快取，且錯圖立即隱藏',async()=>{
 const c=await setup('arrow','decode-html');await c.mount(2);expect(c.broken()).toHaveLength(2);expect(c.count()).toBe(1);
 c.decodeError(true);expect(c.broken()).toHaveLength(1);expect(c.count()).toBe(1);
 await c.renderCopies(3);expect(c.count()).toBe(2);expect(c.rendered('arrow')).toBe(1);
 c.decodeError();expect(c.broken()).toHaveLength(0);expect(c.count()).toBe(2);
 await c.renderCopies(4);expect(c.count()).toBe(2);expect(c.rendered('arrow')).toBe(2);
});

for(const name of names)for(const failure of ['headers-stall','body-stall'] as const){
 test(`筆順 ${name} ${failure} 逾時後重進恢復，晚到不覆蓋成功快取`,async()=>{
  const c=await setup(name,failure);await c.mount();expect(c.count()).toBe(1);expect(c.rendered(name)).toBe(0);
  await act(async()=>vi.advanceTimersByTimeAsync(14_000));
  expect(c.signal()?.aborted??false).toBe(false);
  await c.mount();expect(c.count()).toBe(1);
  await act(async()=>vi.advanceTimersByTimeAsync(1_000));
  await c.mount();expect(c.count()).toBe(2);expect(c.signal()?.aborted).toBe(true);expect(c.rendered(name)).toBe(1);
  await act(async()=>c.release());await c.mount();expect(c.count()).toBe(2);expect(c.rendered(name)).toBe(1);expect(c.broken()).toHaveLength(0);
 });
}

test('成功的筆順素材取得後清除期限，不在15秒後取消已完成下載',async()=>{
 const c=await setup('arrow');await c.mount();expect(c.rendered('arrow')).toBe(1);
 expect(c.signals).toHaveLength(2);
 await act(async()=>vi.advanceTimersByTimeAsync(16_000));
 expect(c.signals.every(s=>!s.aborted)).toBe(true);
 await c.mount();expect(c.count()).toBe(1);expect(c.rendered('arrow')).toBe(1);
});
