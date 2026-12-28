import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { ClayWrite } from '../src/screens/ClayWrite';
import type { CharData } from '../src/data/types';
vi.mock('../src/speech/say', () => ({ say: vi.fn(), sayFeedback: vi.fn() }));
vi.mock('../src/fx/celebrate', () => ({ celebrate: vi.fn(), centerOf: () => ({x:0,y:0}) }));

let dom: JSDOM | undefined;
let root: Root | undefined;
const data = { char: 'ㄧ', say:'ㄧ', hanziWriter:{medians:[[[100,800],[900,800]]]} } as CharData;
const board=()=>document.querySelector('[data-testid="clay-board"]')!;
const svg=()=>board().querySelector('svg')!;
const progress=()=>Number(board().getAttribute('data-progress'));
async function open(){
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
 for(const key of ['window','document','navigator','location','localStorage','HTMLElement','Element','Event','MouseEvent','requestAnimationFrame','cancelAnimationFrame'])vi.stubGlobal(key,key==='window'?dom.window:(dom.window as any)[key]);
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,text:async()=>''})));vi.useFakeTimers();
 const onDone=vi.fn(),onMistake=vi.fn(),onCorrectStroke=vi.fn(),onInstruction=vi.fn();
 root=createRoot(document.getElementById('root')!);
 await act(async()=>root!.render(React.createElement(ClayWrite,{data,onDone,onMistake,onCorrectStroke,onInstruction})));
 vi.spyOn(svg(),'getBoundingClientRect').mockReturnValue({x:0,y:0,left:0,right:1024,top:0,bottom:1024,width:1024,height:1024,toJSON:()=>({})});
 return {onDone,onMistake,onCorrectStroke};
}
function pointer(type:string,x=100,y=100,id=1,primary=true,button=0){
 const event=new dom!.window.MouseEvent(type,{bubbles:true,clientX:x,clientY:y,button});
 Object.defineProperties(event,{pointerId:{value:id},isPrimary:{value:primary},pointerType:{value:'touch'}});
 act(()=>svg().dispatchEvent(event));
}
const tick=()=>act(()=>vi.advanceTimersByTime(800));
const finish=(id=1)=>{pointer('pointermove',900,100,id);tick()};
afterEach(async()=>{
 if(root)await act(async()=>root!.unmount());dom?.window.close();vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals();root=undefined;dom=undefined;
});
test('右鍵不能推完筆順',async()=>{const c=await open();pointer('pointerdown',100,100,1,true,2);finish();expect(progress()).toBe(0);expect(c.onDone).not.toHaveBeenCalled()});
test('次要觸點不能啟動筆順',async()=>{const c=await open();pointer('pointerdown',100,100,2,false);finish(2);expect(progress()).toBe(0);expect(c.onDone).not.toHaveBeenCalled()});
test('其他指標移動不可替主要指標完成筆順',async()=>{const c=await open();pointer('pointerdown');finish(2);expect(progress()).toBe(0);expect(c.onDone).not.toHaveBeenCalled()});
test('其他指標取消不能中斷主要指標',async()=>{const c=await open();pointer('pointerdown');pointer('pointercancel',100,100,2,false);finish();expect(c.onDone).toHaveBeenCalledTimes(1)});
test('其他指標放開不能中斷主要指標',async()=>{const c=await open();pointer('pointerdown');pointer('pointerup',100,100,2,false);finish();expect(c.onDone).toHaveBeenCalledTimes(1)});
test('主要指標取消後遲來移動不推筆順',async()=>{const c=await open();pointer('pointerdown');pointer('pointercancel');finish();expect(progress()).toBe(0);expect(c.onDone).not.toHaveBeenCalled()});
test('主要指標失去捕捉即取消，遲到移動不完成',async()=>{const c=await open();pointer('pointerdown');pointer('lostpointercapture');finish();expect(progress()).toBe(0);expect(c.onDone).not.toHaveBeenCalled()});
test('正常主要指標沿凹槽完成且只記一次',async()=>{const c=await open();pointer('pointerdown');finish();pointer('pointermove',900,100);tick();expect(progress()).toBe(800);expect(c.onCorrectStroke).toHaveBeenCalledTimes(1);expect(c.onDone).toHaveBeenCalledTimes(1)});
test('正常指標推偏仍記一次錯誤不完成',async()=>{const c=await open();pointer('pointerdown');pointer('pointermove',400,500);tick();expect(c.onMistake).toHaveBeenCalledTimes(1);expect(c.onDone).not.toHaveBeenCalled()});
test('主要指標取消後可用下一個主要指標完成',async()=>{const c=await open();pointer('pointerdown');pointer('pointercancel');pointer('pointerdown',100,100,3);finish(3);expect(c.onDone).toHaveBeenCalledTimes(1)});
test('另一個主要指標開始也不覆蓋原拖曳',async()=>{const c=await open();pointer('pointerdown');pointer('pointerdown',100,100,3);finish(3);expect(progress()).toBe(0);finish();expect(c.onDone).toHaveBeenCalledTimes(1)});
test('觸點在會重畫的筆畫上，指標捕捉由穩定的SVG承接',async()=>{
 await open();const host=svg(),child=host.querySelector('path')!;
 const stable=vi.fn(),unstable=vi.fn();
 Object.defineProperty(host,'setPointerCapture',{value:stable});
 Object.defineProperty(child,'setPointerCapture',{value:unstable});
 const event=new dom!.window.MouseEvent('pointerdown',{bubbles:true,clientX:100,clientY:100,button:0});
 Object.defineProperties(event,{pointerId:{value:1},isPrimary:{value:true},pointerType:{value:'touch'}});
 act(()=>child.dispatchEvent(event));
 expect(stable).toHaveBeenCalledWith(1);expect(unstable).not.toHaveBeenCalled();
});

for(const event of ['blur','pagehide','visibilitychange'] as const){
 test(`推黏土中 ${event} 取消舊指標，保留已推進度並允許新指標`,async()=>{
  const c=await open();let visibility='visible';
  Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>visibility});
  pointer('pointerdown');pointer('pointermove',400,100);expect(progress()).toBe(300);
  if(event==='visibilitychange')visibility='hidden';
  act(()=> (event==='visibilitychange'?document:window).dispatchEvent(new Event(event)));
  visibility='visible';
  if(event==='pagehide')act(()=>window.dispatchEvent(new Event('pageshow')));
  if(event==='visibilitychange')act(()=>document.dispatchEvent(new Event('visibilitychange')));
  finish();expect(progress()).toBe(300);expect(c.onDone).not.toHaveBeenCalled();
  pointer('pointerdown',400,100,3);finish(3);expect(progress()).toBe(800);expect(c.onDone).toHaveBeenCalledTimes(1);
 });
}
test('頁面已隱藏而通知未送達，遲到的起手不得開始黏土筆順',async()=>{
 const c=await open();let visibility='hidden';
 Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>visibility});
 pointer('pointerdown');visibility='visible';finish();
 expect(progress()).toBe(0);expect(c.onDone).not.toHaveBeenCalled();
});
test('隱藏狀態的遲到移動不得推完，恢復後同一舊指標也無效',async()=>{
 const c=await open();let visibility='visible';
 Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>visibility});
 pointer('pointerdown');visibility='hidden';pointer('pointermove',400,100);
 visibility='visible';finish();expect(progress()).toBe(0);expect(c.onDone).not.toHaveBeenCalled();
});
test('pagehide 之後到 pageshow 前的遲到起手不能推筆順',async()=>{
 const c=await open();act(()=>window.dispatchEvent(new Event('pagehide')));
 act(()=>document.dispatchEvent(new Event('visibilitychange')));
 pointer('pointerdown');finish();expect(progress()).toBe(0);expect(c.onDone).not.toHaveBeenCalled();
 act(()=>window.dispatchEvent(new Event('pageshow')));pointer('pointerdown');finish();expect(c.onDone).toHaveBeenCalledTimes(1);
});
test('仍可見的 visibilitychange 不取消正常推黏土手勢',async()=>{
 const c=await open();pointer('pointerdown');act(()=>document.dispatchEvent(new Event('visibilitychange')));
 finish();expect(c.onDone).toHaveBeenCalledTimes(1);
});
