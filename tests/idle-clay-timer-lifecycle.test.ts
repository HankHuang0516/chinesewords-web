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
const two = {char:'ㄒ', say:'ㄒ', hanziWriter:{medians:[[[100,800],[900,800]],[[500,800],[500,100]]]}} as CharData;
const board=()=>document.querySelector('[data-testid="clay-board"]')!;
const svg=()=>board().querySelector('svg')!;
const progress=()=>Number(board().getAttribute('data-progress'));
async function open(initial=data){
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
 for(const key of ['window','document','navigator','location','localStorage','HTMLElement','Element','Event','MouseEvent','requestAnimationFrame','cancelAnimationFrame'])vi.stubGlobal(key,key==='window'?dom.window:(dom.window as any)[key]);
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,text:async()=>''})));vi.useFakeTimers({toFake:['setTimeout','clearTimeout','Date','performance','requestAnimationFrame','cancelAnimationFrame']});
 const onDone=vi.fn(),onMistake=vi.fn(),onCorrectStroke=vi.fn(),onInstruction=vi.fn();
 root=createRoot(document.getElementById('root')!);
 await act(async()=>root!.render(React.createElement(ClayWrite,{data:initial,onDone,onMistake,onCorrectStroke,onInstruction})));
 vi.spyOn(svg(),'getBoundingClientRect').mockReturnValue({x:0,y:0,left:0,right:1024,top:0,bottom:1024,width:1024,height:1024,toJSON:()=>({})});
 return {onDone,onMistake,onCorrectStroke,onInstruction};
}
function pointer(type:string,x=100,y=100,id=1,primary=true,button=0){
 const event=new dom!.window.MouseEvent(type,{bubbles:true,clientX:x,clientY:y,button});
 Object.defineProperties(event,{pointerId:{value:id},isPrimary:{value:primary},pointerType:{value:'touch'}});
 act(()=>svg().dispatchEvent(event));
}
afterEach(async()=>{
 if(root)await act(async()=>root!.unmount());dom?.window.close();vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals();root=undefined;dom=undefined;
});

const state=()=>board().getAttribute('data-state');
const advance=(ms:number)=>act(()=>vi.advanceTimersByTime(ms));
const miss=()=>{pointer('pointerdown');pointer('pointermove',400,500);pointer('pointerup');};
const complete=()=>{pointer('pointerdown');pointer('pointermove',900,100);pointer('pointerup');};
async function unmount(){await act(async()=>root!.unmount());root=undefined;}

test('正常完成仍於700ms回報一次',async()=>{const c=await open();complete();advance(699);expect(c.onDone).not.toHaveBeenCalled();advance(1);expect(c.onDone).toHaveBeenCalledTimes(1);expect(state()).toBe('done');});
test('完成後立刻重寫，已卸載的舊練習不得回報完成',async()=>{const c=await open();complete();await unmount();advance(1000);expect(c.onDone).not.toHaveBeenCalled();});
test('第三次偏離後先寫完，待執行的示範不得蓋掉完成狀態',async()=>{const c=await open();miss();miss();miss();complete();advance(500);expect(state()).toBe('done');advance(2600);expect(state()).toBe('done');expect(c.onDone).toHaveBeenCalledTimes(1);});
test('第三次偏離後先完成第一筆，舊示範不得蓋掉筆畫切換',async()=>{await open(two);miss();miss();miss();complete();advance(500);expect(state()).toBe('stroke-done');advance(100);expect(state()).toBe('ready');expect(board().getAttribute('data-stroke')).toBe('1');advance(3000);expect(state()).toBe('ready');expect(progress()).toBe(0);});
test('三次偏離後未寫完仍正常示範35%',async()=>{const c=await open();miss();miss();miss();advance(451);expect(state()).toBe('demo');advance(2600);expect(state()).toBe('ready');expect(progress()).toBe(280);expect(c.onDone).not.toHaveBeenCalled();});
test('多次偏離只排一個示範，卸載清除待執行工作',async()=>{await open();miss();miss();miss();miss();miss();await unmount();expect(vi.getTimerCount()).toBe(0);});
test('示範進行時卸載停止動畫',async()=>{await open();miss();miss();miss();advance(500);expect(state()).toBe('demo');await unmount();expect(vi.getTimerCount()).toBe(0);});
test('第一筆完成後卸載取消切換下一筆的待執行工作',async()=>{await open(two);complete();await unmount();expect(vi.getTimerCount()).toBe(0);});
test('五次偏離只排一次示範而不重複發動動畫',async()=>{await open();for(let i=0;i<5;i++)miss();advance(500);expect(state()).toBe('demo');expect(vi.getTimerCount()).toBe(6);advance(2600);expect(state()).toBe('ready');});
test('示範開始取消當下拖曳，舊指標不能在示範後繼續寫',async()=>{const c=await open();miss();miss();miss();pointer('pointerdown');advance(3100);expect(state()).toBe('ready');expect(progress()).toBe(280);pointer('pointermove',900,100);advance(800);expect(progress()).toBe(280);expect(c.onDone).not.toHaveBeenCalled();});
test('多筆正常完成在550ms後進下一筆，最終只回報一次',async()=>{const c=await open(two);complete();advance(549);expect(state()).toBe('stroke-done');advance(1);expect(board().getAttribute('data-stroke')).toBe('1');pointer('pointerdown',500,100);pointer('pointermove',500,800);pointer('pointerup');advance(700);expect(state()).toBe('done');expect(c.onDone).toHaveBeenCalledTimes(1);expect(c.onCorrectStroke).toHaveBeenCalledTimes(2);});
