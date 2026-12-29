import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useSingleTouchActivation } from '../src/components/useSingleTouchActivation';

let dom:JSDOM|undefined, root:Root|undefined;
let button:HTMLButtonElement;
let hit:HTMLElement|null, sy=0;
let sideways=false;
const listeners=new Set<()=>void>();
function rotate(value:boolean){sideways=value;act(()=>listeners.forEach(f=>f()));}
const fn=vi.fn();
function Harness({enabled,buttonDisabled=!enabled}:{enabled:boolean;buttonDisabled?:boolean}) {
  const events=useSingleTouchActivation(enabled,fn);
  return React.createElement('button',{...events,disabled:buttonDisabled},'下一步');
}
async function mount(enabled=true,buttonDisabled=!enabled){
  dom=new JSDOM('<div id="root"></div><div id="other"></div>',{url:'https://example.test/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
  for(const k of ['window','document','navigator','HTMLElement','Element','Node','Event','MouseEvent','KeyboardEvent'])vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.useFakeTimers();fn.mockClear();sy=0;sideways=false;listeners.clear();
  dom.window.matchMedia=(q:string)=>({get matches(){return sideways&&q.includes('landscape')},addEventListener:(_e:string,f:()=>void)=>listeners.add(f),removeEventListener:(_e:string,f:()=>void)=>listeners.delete(f)}) as unknown as MediaQueryList;
  Object.defineProperty(window,'scrollY',{configurable:true,get:()=>sy});
  Object.defineProperty(document,'elementFromPoint',{configurable:true,value:()=>hit});
  root=createRoot(document.getElementById('root')!);
  await act(async()=>root!.render(React.createElement(Harness,{enabled,buttonDisabled})));
  button=document.querySelector('button')!;hit=button;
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
afterEach(async()=>{if(root)await act(async()=>root!.unmount());root=undefined;dom?.window.close();dom=undefined;vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals()});



test('轉直後遲到放開和相容 click 不得跳題',async()=>{
 await mount();down();rotate(true);rotate(false);up();tick(400);expect(fn).not.toHaveBeenCalled();click();expect(fn).not.toHaveBeenCalled();tap();tick(400);expect(fn).toHaveBeenCalledTimes(1);
});
test('轉直後已等待的補點不能跳題',async()=>{
 await mount();tap();rotate(true);rotate(false);tick(400);expect(fn).not.toHaveBeenCalled();click();expect(fn).not.toHaveBeenCalled();
});
test('尚未收到橫放事件，補點不得跳題',async()=>{
 await mount();tap();sideways=true;tick(400);expect(fn).not.toHaveBeenCalled();
});
test('橫放事件尚未到，遲到起手不接受',async()=>{
 await mount();sideways=true;down();sideways=false;up();tick(400);expect(fn).not.toHaveBeenCalled();click();expect(fn).not.toHaveBeenCalled();
});
test('轉直提示開著時補點和 click 不得跳題',async()=>{
 await mount();tap();const d=document.createElement('dialog');d.className='orientation-notice';d.open=true;document.body.append(d);tick(400);click();expect(fn).not.toHaveBeenCalled();
});
test('直放媒體事件不取消合法補點',async()=>{
 await mount();tap();rotate(false);tick(400);expect(fn).toHaveBeenCalledTimes(1);
});
test('橫放事件尚未到，移動使舊手勢失效',async()=>{
 await mount();down();sideways=true;pointer('pointermove');sideways=false;up();tick(400);expect(fn).not.toHaveBeenCalled();click();expect(fn).not.toHaveBeenCalled();
});
test('橫放事件尚未到，放開使舊手勢失效',async()=>{
 await mount();down();sideways=true;up();sideways=false;tick(400);expect(fn).not.toHaveBeenCalled();click();expect(fn).not.toHaveBeenCalled();
});
test('提示開著原生 click 不啟用，關閉後鍵盤仍可用',async()=>{
 await mount();const d=document.createElement('dialog');d.className='orientation-notice';d.open=true;document.body.append(d);click(0);expect(fn).not.toHaveBeenCalled();d.open=false;click(0);expect(fn).toHaveBeenCalledTimes(1);
});
