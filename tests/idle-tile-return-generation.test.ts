// Known failing cases: qa-playbook #175; enable only with the corresponding fix.
import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { TileBoard } from '../src/components/TileBoard';

vi.mock('../src/speech/say', () => ({ sayFeedback: vi.fn(), stopSaying: vi.fn() }));
let dom: JSDOM | undefined;
let root: Root | undefined;
const slots = [{ c: 'ㄅ', z: null }];
const tiles = ['ㄅ','ㄆ','ㄇ'].map((c,i)=>({id:String(i),item:{c,z:null},rotate:0}));
const returning = () => document.querySelector<HTMLElement>('[data-testid="tile-returning"]');
const btn = (c:string)=>document.querySelector<HTMLButtonElement>(`button[data-char="${c}"]`)!;
const rect=(x:number,y:number)=>({x,y,left:x,right:x+80,top:y,bottom:y+80,width:80,height:80,toJSON:()=>({})});
async function open(){
  dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
  for(const k of ['window','document','navigator','HTMLElement','Element','Event','MouseEvent']) vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  vi.useFakeTimers();
  vi.stubGlobal('requestAnimationFrame',(cb:FrameRequestCallback)=>setTimeout(()=>cb(Date.now()),16));
  const onWrong=vi.fn(()=>true),onComplete=vi.fn();
  root=createRoot(document.getElementById('root')!);
  await act(async()=>root!.render(React.createElement(TileBoard,{slots,tiles,onWrong,onComplete})));
  vi.spyOn(document.querySelector('[data-testid="slot"]')!,'getBoundingClientRect').mockReturnValue(rect(100,100));
  for(const c of ['ㄅ','ㄆ','ㄇ']) vi.spyOn(btn(c),'getBoundingClientRect').mockReturnValue(rect(20,250));
  return {onWrong,onComplete};
}
function pointer(target:EventTarget,type:string,x=20,y=250){
  const ev=new dom!.window.MouseEvent(type,{bubbles:true,clientX:x,clientY:y,button:0});
  Object.defineProperties(ev,{pointerId:{value:1},isPrimary:{value:true},pointerType:{value:'touch'}});
  act(()=>target.dispatchEvent(ev));
}
function drop(c:string){pointer(btn(c),'pointerdown');pointer(window,'pointerup',140,140);}
function tick(ms:number){act(()=>vi.advanceTimersByTime(ms));}
afterEach(async()=>{
  if(root)await act(async()=>root!.unmount());dom?.window.close();
  vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals();root=undefined;dom=undefined;
});
test('單次放錯卡有完整返回動畫並於 950ms 清除',async()=>{
  const c=await open();drop('ㄆ');expect(returning()?.dataset.char).toBe('ㄆ');
  tick(32);expect(returning()?.style.top).toBe('290px');
  tick(917);expect(returning()).not.toBeNull();tick(1);expect(returning()).toBeNull();
  expect(c.onWrong).toHaveBeenCalledTimes(1);expect(c.onComplete).not.toHaveBeenCalled();
});
test.skip('同一張錯卡重放時，前一次到期不得提前清除第二次返回動畫',async()=>{
  const c=await open();drop('ㄆ');tick(500);drop('ㄆ');
  tick(32);expect(returning()?.style.top).toBe('290px');
  tick(418);console.log('第二次動畫經過450ms，首次 timer 到期：',returning()?.dataset.char??'removed');
  expect(returning()?.dataset.char).toBe('ㄆ');
  tick(499);expect(returning()).not.toBeNull();tick(1);expect(returning()).toBeNull();
  expect(c.onWrong).toHaveBeenCalledTimes(2);
});
test('不同錯卡重放不被前一卡的 timer 清除，仍各記一次',async()=>{
  const c=await open();drop('ㄆ');tick(500);drop('ㄇ');tick(450);
  expect(returning()?.dataset.char).toBe('ㄇ');tick(500);expect(returning()).toBeNull();
  expect(c.onWrong).toHaveBeenCalledTimes(2);
});
test('返回動畫中改放正確卡，清除錯卡動畫並完成一次',async()=>{
  const c=await open();drop('ㄆ');tick(500);drop('ㄅ');expect(returning()).toBeNull();
  tick(1000);expect(c.onComplete).toHaveBeenCalledTimes(1);expect(c.onWrong).toHaveBeenCalledTimes(1);
});
test.skip('快速重放時，舊 requestAnimationFrame 不得提前啟動新卡的移動',async()=>{
  await open();drop('ㄆ');tick(16);drop('ㄆ');
  expect(returning()?.style.top).toBe('140px');
  tick(16);console.log('新返回動畫自己的第二幀未到：',returning()?.style.top);
  expect(returning()?.style.top).toBe('140px');
  tick(16);expect(returning()?.style.top).toBe('290px');
});
