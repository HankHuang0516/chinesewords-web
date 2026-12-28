import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useSingleTouchActivation } from '../src/components/useSingleTouchActivation';

let dom:JSDOM|undefined, root:Root|undefined;
let button:HTMLButtonElement, other:HTMLElement;
let hit:HTMLElement|null, sy=0;
const fn=vi.fn();
function Harness({enabled,buttonDisabled=!enabled}:{enabled:boolean;buttonDisabled?:boolean}) {
  const events=useSingleTouchActivation(enabled,fn);
  return React.createElement('button',{...events,disabled:buttonDisabled},'下一步');
}
async function mount(enabled=true,buttonDisabled=!enabled){
  dom=new JSDOM('<div id="root"></div><div id="other"></div>',{url:'https://example.test/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
  for(const k of ['window','document','navigator','HTMLElement','Element','Node','Event','MouseEvent','KeyboardEvent'])vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.useFakeTimers();fn.mockClear();sy=0;
  Object.defineProperty(window,'scrollY',{configurable:true,get:()=>sy});
  Object.defineProperty(document,'elementFromPoint',{configurable:true,value:()=>hit});
  root=createRoot(document.getElementById('root')!);
  await act(async()=>root!.render(React.createElement(Harness,{enabled,buttonDisabled})));
  button=document.querySelector('button')!;other=document.getElementById('other')!;hit=button;
}
function pointer(type:string,{x=50,y=50,id=1,primary=true,kind='touch',target=button}: {x?:number;y?:number;id?:number;primary?:boolean;kind?:string;target?:HTMLElement}={}){
  const e=new dom!.window.MouseEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,button:0});
  Object.defineProperties(e,{pointerId:{value:id},isPrimary:{value:primary},pointerType:{value:kind}});
  act(()=>target.dispatchEvent(e));
}
const down=()=>pointer('pointerdown');
const up=()=>pointer('pointerup');
const tap=()=>{down();up()};
const tick=(ms:number)=>act(()=>vi.advanceTimersByTime(ms));
function click(detail=1){act(()=>button.dispatchEvent(new dom!.window.MouseEvent('click',{bubbles:true,cancelable:true,detail})))}
function scroll(y:number){sy=y;act(()=>window.dispatchEvent(new Event('scroll')))}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());root=undefined;dom?.window.close();dom=undefined;vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals()});

test('實際觸控有 pointerup 而缺 click，寬限期後只交棒一次，晚到 click 不再重複',async()=>{
 await mount();tap();tick(349);expect(fn).not.toHaveBeenCalled();tick(1);expect(fn).toHaveBeenCalledTimes(1);click();tick(500);expect(fn).toHaveBeenCalledTimes(1);
});
test('原生 click 立即優先，清掉等待中的替代動作',async()=>{
 await mount();tap();click();expect(fn).toHaveBeenCalledTimes(1);expect(vi.getTimerCount()).toBe(0);tick(400);expect(fn).toHaveBeenCalledTimes(1);
});
test('移動超過門檻即使回到原點，也不可當成一次點按',async()=>{
 await mount();down();pointer('pointermove',{x:79});up();tick(400);expect(fn).not.toHaveBeenCalled();click();expect(fn).not.toHaveBeenCalled();click(0);expect(fn).toHaveBeenCalledTimes(1);
});
test('pointercancel 不得啟用，下一次合法點按仍可用',async()=>{
 await mount();down();pointer('pointercancel');up();tick(400);expect(fn).not.toHaveBeenCalled();tap();tick(400);expect(fn).toHaveBeenCalledTimes(1);
});
test('不是原主指標的 pointerup 不得交棒',async()=>{
 await mount();down();pointer('pointerup',{id:2});tick(400);expect(fn).not.toHaveBeenCalled();
});
test('非主要觸控不建立備援動作',async()=>{
 await mount();pointer('pointerdown',{primary:false});pointer('pointerup',{primary:false});tick(400);expect(fn).not.toHaveBeenCalled();
});
test('按下後捲動不算點按',async()=>{
 await mount();down();scroll(25);up();/* layout may return to the old position before its scroll event */ sy=0;tick(400);expect(fn).not.toHaveBeenCalled();
});
test('放開後使用者捲動會取消尚未發生的交棒',async()=>{
 await mount();tap();scroll(25);tick(400);expect(fn).not.toHaveBeenCalled();
});
test('放開後另一個指標動作會取消舊點按',async()=>{
 await mount();tap();pointer('pointerdown',{target:other,id:2});tick(400);expect(fn).not.toHaveBeenCalled();
});
test('放開時未真正命中按鈕，不予交棒',async()=>{
 await mount();down();hit=other;up();tick(400);expect(fn).not.toHaveBeenCalled();
});
test('等待後按鈕被其他元件蓋住，不予交棒',async()=>{
 await mount();tap();hit=other;tick(400);expect(fn).not.toHaveBeenCalled();
});
test('等待中變成 disabled 不予交棒',async()=>{
 await mount();tap();await act(async()=>root!.render(React.createElement(Harness,{enabled:false})));tick(400);expect(fn).not.toHaveBeenCalled();
});
test('卸載移除待辦計時器且不得交棒',async()=>{
 await mount();tap();await act(async()=>root!.unmount());root=undefined;expect(vi.getTimerCount()).toBe(0);tick(400);expect(fn).not.toHaveBeenCalled();
});
test('鍵盤輔助 click 不等備援，重複 click 不再次交棒',async()=>{
 await mount();click(0);expect(fn).toHaveBeenCalledTimes(1);click(0);tick(400);expect(fn).toHaveBeenCalledTimes(1);
});
test('滑鼠原生 click 仍可用且只交棒一次',async()=>{
 await mount();pointer('pointerdown',{kind:'mouse'});pointer('pointerup',{kind:'mouse'});click();expect(fn).toHaveBeenCalledTimes(1);tick(400);expect(fn).toHaveBeenCalledTimes(1);
});
test('主要觸控開始後，非主要的 release 不得啟用',async()=>{
 await mount();down();pointer('pointerup',{primary:false});tick(400);expect(fn).not.toHaveBeenCalled();
});
test('非主要觸控起手不會建立待辦，即使後續 release 標成主要',async()=>{
 await mount();pointer('pointerdown',{primary:false});up();tick(400);expect(fn).not.toHaveBeenCalled();
});
test('為滑鼠起手不會建立觸控備援，即使異常 release 是 touch',async()=>{
 await mount();pointer('pointerdown',{kind:'mouse'});up();tick(400);expect(fn).not.toHaveBeenCalled();
});
test('放開時位移超過門檻即使沒有 move 事件也不得啟用',async()=>{
 await mount();down();pointer('pointerup',{x:80});tick(400);expect(fn).not.toHaveBeenCalled();
});
test('放開後捲動又回原位，仍視為不同手勢取消',async()=>{
 await mount();tap();scroll(30);scroll(0);tick(400);expect(fn).not.toHaveBeenCalled();
});
test('放開當下未命中按鈕，後來重新露出仍不啟用',async()=>{
 await mount();down();hit=other;up();hit=button;tick(400);expect(fn).not.toHaveBeenCalled();
});
test('停用時立刻釋放等待中的備援計時器',async()=>{
 await mount();tap();await act(async()=>root!.render(React.createElement(Harness,{enabled:false})));expect(vi.getTimerCount()).toBe(0);tick(400);expect(fn).not.toHaveBeenCalled();
});
test('disabled 按鈕不建立新備援，也不接受合成 click',async()=>{
 await mount(false,false);tap();expect(vi.getTimerCount()).toBe(0);click(0);tick(400);expect(fn).not.toHaveBeenCalled();
});
test('等待中若捲動位置已改但 scroll 事件尚未送達，拋棄備援',async()=>{
 await mount();tap();sy=25;tick(400);expect(fn).not.toHaveBeenCalled();
});

for (const kind of ['blur','pagehide','visibilitychange'] as const) {
  for (const stage of ['down','pending'] as const) {
    test(`下一步 ${stage} 遇 ${kind}：取消舊觸控，遲到 click 不前進且新觸控可用`, async () => {
      await mount();
      let visibility = 'visible';
      Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>visibility});
      if (stage === 'down') down(); else tap();
      if (kind === 'visibilitychange') visibility = 'hidden';
      act(()=> (kind === 'visibilitychange' ? document : window).dispatchEvent(new Event(kind)));
      visibility = 'visible';
      if (kind === 'pagehide') act(()=>window.dispatchEvent(new Event('pageshow')));
      if (kind === 'visibilitychange') act(()=>document.dispatchEvent(new Event('visibilitychange')));
      if (stage === 'down') up();
      tick(400);
      expect(fn).not.toHaveBeenCalled();
      click();
      expect(fn).not.toHaveBeenCalled();
      tap(); tick(400);
      expect(fn).toHaveBeenCalledTimes(1);
    });
  }
}

test('頁面已隱藏但通知未送達時，遲到的按下／放開／click 不可前進',async()=>{
  await mount();
  Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
  tap(); click(); tick(400); expect(fn).not.toHaveBeenCalled();
});
test('放開後頁面已隱藏但通知未送達，備援時間到不得前進',async()=>{
  await mount();tap();
  Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
  tick(400);expect(fn).not.toHaveBeenCalled();
});
test('pagehide 後即使 visibilityState 仍 visible，pageshow 前的遲到操作不得前進',async()=>{
  await mount();
  act(()=>window.dispatchEvent(new Event('pagehide')));
  tap();click();tick(400);expect(fn).not.toHaveBeenCalled();
  act(()=>window.dispatchEvent(new Event('pageshow')));
  tap();tick(400);expect(fn).toHaveBeenCalledTimes(1);
});

test('主要觸點放開前失去捕捉，舊 pointerup 不觸發備援，下一次正常點按可用',async()=>{
 await mount();down();pointer('lostpointercapture');up();tick(400);expect(fn).not.toHaveBeenCalled();
 tap();tick(400);expect(fn).toHaveBeenCalledTimes(1);
});
test('主要觸點放開前失去捕捉，遲到原生 click 也不得前進',async()=>{
 await mount();down();pointer('lostpointercapture');up();click();expect(fn).not.toHaveBeenCalled();tick(400);expect(fn).not.toHaveBeenCalled();
 click(0);expect(fn).toHaveBeenCalledTimes(1);
});
test('正常觸控放開後自動失去捕捉不取消合法備援',async()=>{
 await mount();tap();pointer('lostpointercapture');tick(400);expect(fn).toHaveBeenCalledTimes(1);
});
test('其他觸點失去捕捉不取消主要觸控',async()=>{
 await mount();down();pointer('lostpointercapture',{id:2,primary:false});up();tick(400);expect(fn).toHaveBeenCalledTimes(1);
});
