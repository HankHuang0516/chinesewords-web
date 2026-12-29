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
let sideways=false;
const listeners=new Set<()=>void>();
function rotate(value:boolean){sideways=value;act(()=>listeners.forEach(f=>f()));}
const data = { char: 'ㄧ', say:'ㄧ', hanziWriter:{medians:[[[100,800],[900,800]]]} } as CharData;
const board=()=>document.querySelector('[data-testid="clay-board"]')!;
const svg=()=>board().querySelector('svg')!;
const progress=()=>Number(board().getAttribute('data-progress'));
async function open(){
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
 for(const key of ['window','document','navigator','location','localStorage','HTMLElement','Element','Event','MouseEvent','requestAnimationFrame','cancelAnimationFrame'])vi.stubGlobal(key,key==='window'?dom.window:(dom.window as any)[key]);
 sideways=false;listeners.clear();
 dom.window.matchMedia=(q:string)=>({get matches(){return sideways&&q.includes('landscape')},addEventListener:(_e:string,f:()=>void)=>listeners.add(f),removeEventListener:(_e:string,f:()=>void)=>listeners.delete(f)}) as unknown as MediaQueryList;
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

test('橫放轉直取消舊黏土指標，保留進度並允許新起手',async()=>{
 const c=await open();pointer('pointerdown');pointer('pointermove',400,100);expect(progress()).toBe(300);
 rotate(true);rotate(false);finish();expect(progress()).toBe(300);expect(c.onDone).not.toHaveBeenCalled();expect(c.onMistake).not.toHaveBeenCalled();
 pointer('pointerdown',400,100,3);finish(3);expect(progress()).toBe(800);expect(c.onCorrectStroke).toHaveBeenCalledTimes(1);expect(c.onDone).toHaveBeenCalledTimes(1);
});
test('已橫放但事件尚未到，移動不可推完且舊指標不可恢復',async()=>{
 const c=await open();pointer('pointerdown');pointer('pointermove',400,100);expect(progress()).toBe(300);
 sideways=true;finish();sideways=false;finish();expect(progress()).toBe(300);expect(c.onDone).not.toHaveBeenCalled();
});
test('已橫放但事件尚未到，遲到起手無效',async()=>{
 const c=await open();sideways=true;pointer('pointerdown');sideways=false;finish();expect(progress()).toBe(0);expect(c.onDone).not.toHaveBeenCalled();
});
test('轉直提示未關閉時，舊指標移動不得完成',async()=>{
 const c=await open();pointer('pointerdown');pointer('pointermove',400,100);
 const d=document.createElement('dialog');d.className='orientation-notice';d.open=true;document.body.append(d);
 finish();d.open=false;finish();expect(progress()).toBe(300);expect(c.onDone).not.toHaveBeenCalled();
});
test('轉直提示未關閉時，遲到起手不得完成',async()=>{
 const c=await open();const d=document.createElement('dialog');d.className='orientation-notice';d.open=true;document.body.append(d);
 pointer('pointerdown');d.open=false;finish();expect(progress()).toBe(0);expect(c.onDone).not.toHaveBeenCalled();
});
test('直放時可正常推完，不因正常媒體事件取消',async()=>{
 const c=await open();pointer('pointerdown');pointer('pointermove',400,100);rotate(false);finish();expect(progress()).toBe(800);expect(c.onDone).toHaveBeenCalledTimes(1);
});
