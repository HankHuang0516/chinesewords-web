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
afterEach(async()=>{if(root)await act(async()=>root!.unmount());root=undefined;dom?.window.close();dom=undefined;vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals()});


for(const target of ['inside','outside'] as const)test('多指並存不應把下一步當成單指點按 '+target,async()=>{
 await mount();down();
 pointer('pointerdown',{target:target==='inside'?button:other,id:2,primary:false});
 up();tick(400);expect(fn).not.toHaveBeenCalled();
 click();expect(fn).not.toHaveBeenCalled();
 tap();tick(400);expect(fn).toHaveBeenCalledTimes(1);
});
