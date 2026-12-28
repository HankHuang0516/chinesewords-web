import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { DictationRecall } from '../src/screens/DictationRecall';
import type { Lesson } from '../src/data/types';

vi.mock('../src/speech/say', () => ({ say: vi.fn(), sayDictationPrompt: vi.fn(), sayFeedback: vi.fn() }));
vi.mock('../src/fx/celebrate', () => ({ celebrate: vi.fn(), centerOf: vi.fn() }));
vi.mock('../src/art/Art', () => ({ Art: () => null }));
vi.mock('../src/components/GestureGuide', () => ({ GestureGuide: () => null }));

const data = (JSON.parse(readFileSync('public/content/k1-00.json', 'utf8')) as Lesson).chars.find(c => c.char === '三')!;
let dom: JSDOM | undefined;
let root: Root | undefined;
const board = () => document.querySelector<HTMLElement>('[data-testid="dictation-board"]')!;
const clear = () => document.querySelector<HTMLButtonElement>('[data-testid="btn-dictation-clear"]')!;
const submit = () => document.querySelector<HTMLButtonElement>('[data-testid="btn-dictation-submit"]')!;
const ink = () => [...board().querySelectorAll('polyline')].map(p => p.getAttribute('points'));
async function open() {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/', virtualConsole: new VirtualConsole(), pretendToBeVisual: true });
  for (const key of ['window','document','navigator','location','localStorage','HTMLElement','Element','Event','MouseEvent']) vi.stubGlobal(key,key==='window'?dom.window:(dom.window as any)[key]);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  const onResult = vi.fn(), capture=vi.fn();
  root = createRoot(document.getElementById('root')!);
  await act(async () => root!.render(React.createElement(DictationRecall, {data,guideKey:'test',guideSeen:true,onGuideSeen:vi.fn(),isRepeat:false,canReappear:true,onResult,onNext:vi.fn(),onBackToMap:vi.fn()})));
  Object.defineProperty(board(),'setPointerCapture',{value:capture});
  vi.spyOn(board(),'getBoundingClientRect').mockReturnValue({x:0,y:0,left:0,right:100,top:0,bottom:100,width:100,height:100,toJSON:()=>({})});
  return {onResult,capture};
}
function pointer(type:string,x=20,y=30,id=1,primary=true,button=0) {
  const e=new dom!.window.MouseEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,button});
  Object.defineProperties(e,{pointerId:{value:id},isPrimary:{value:primary},pointerType:{value:'touch'}});
  act(()=>board().dispatchEvent(e));
}
/** 沒有一筆寫完＝沒寫：不給 0 分，留在原題提醒（12/25）。 */
function expectReminder(c:{onResult:ReturnType<typeof vi.fn>}) { expect(c.onResult).not.toHaveBeenCalled(); expect(document.querySelector('.dictation-prompt')!.textContent).toContain('還沒寫字喔'); }
function drag() { pointer('pointerdown');pointer('pointermove',80,30); }
function click(el:HTMLElement) { act(()=>el.click()); }
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.restoreAllMocks();vi.unstubAllGlobals();root=undefined;dom=undefined;});
test('主指標正常寫完只儲存一筆',async()=>{const c=await open();drag();expect(clear().disabled).toBe(true);pointer('pointerup');expect(ink()).toEqual(['20,30 80,30']);expect(clear().disabled).toBe(false);expect(c.capture).toHaveBeenCalledWith(1);pointer('lostpointercapture');expect(ink()).toHaveLength(1);});
test('正常三筆默寫保留計分',async()=>{const c=await open();for(const stroke of data.hanziWriter.medians){const pts=stroke.map(([x,y])=>[x/1024*100,(900-y)/1024*100]);pointer('pointerdown',...pts[0] as [number,number]);for(const pos of pts.slice(1))pointer('pointermove',...pos as [number,number]);pointer('pointerup');}click(submit());expect(c.onResult).toHaveBeenCalledTimes(1);expect(c.onResult.mock.calls[0][0]).toBeGreaterThanOrEqual(80);});
test('右鍵不能寫入或拿到相似度',async()=>{const c=await open();pointer('pointerdown',20,30,1,true,2);pointer('pointermove',80,30,1,true,2);pointer('pointerup',80,30,1,true,2);expect(ink()).toHaveLength(0);click(submit());expectReminder(c);});
test('非主要指標不得獨立寫入',async()=>{const c=await open();pointer('pointerdown',20,30,2,false);pointer('pointermove',80,30,2,false);pointer('pointerup',80,30,2,false);expect(ink()).toHaveLength(0);expect(c.capture).not.toHaveBeenCalled();});
test('主指標取消丟棄整筆，晚到的放開也不計分',async()=>{const c=await open();drag();pointer('pointercancel');expect(ink()).toHaveLength(0);pointer('pointerup');click(submit());expectReminder(c);});
test('非主要指標移動不可改寫主指標筆跡',async()=>{await open();drag();pointer('pointermove',50,80,2,false);expect(ink()).toEqual(['20,30 80,30']);pointer('pointerup');expect(ink()).toEqual(['20,30 80,30']);});
test('非主要指標放開不可提早提交筆跡',async()=>{await open();drag();pointer('pointerup',80,30,2,false);expect(clear().disabled).toBe(true);pointer('pointermove',90,30);pointer('pointerup');expect(ink()).toEqual(['20,30 80,30 90,30']);});
test('非主要指標取消不可提早提交或丟棄主筆跡',async()=>{await open();drag();pointer('pointercancel',20,30,2,false);expect(clear().disabled).toBe(true);pointer('pointermove',90,30);pointer('pointerup');expect(ink()).toEqual(['20,30 80,30 90,30']);});
test('重複開始和不同主要指標不可蓋掉現有筆跡',async()=>{await open();drag();pointer('pointerdown',50,80,1,true);pointer('pointerdown',60,80,3,true);pointer('pointermove',90,30);pointer('pointerup');expect(ink()).toEqual(['20,30 80,30 90,30']);});
test('失去主指標捕獲時丟棄未完成筆跡，可再寫',async()=>{await open();drag();pointer('lostpointercapture');expect(ink()).toHaveLength(0);pointer('pointerup');drag();pointer('pointerup');expect(ink()).toEqual(['20,30 80,30']);});
test('失去其他指標捕獲不影響主筆跡',async()=>{await open();drag();pointer('lostpointercapture',20,30,2,false);pointer('pointermove',90,30);pointer('pointerup');expect(ink()).toEqual(['20,30 80,30 90,30']);});
test('清除時捨棄未放開的筆跡，遲到放開不能重新存入',async()=>{await open();drag();pointer('pointerup');drag();click(clear());expect(ink()).toHaveLength(0);pointer('pointerup');expect(ink()).toHaveLength(0);});
test('交卷只用已完成筆跡，畫面亦不保留未放開的筆',async()=>{const c=await open();drag();click(submit());expectReminder(c);expect(ink()).toHaveLength(0);pointer('pointerup');expect(ink()).toHaveLength(0);});

for (const event of ['blur','pagehide','visibilitychange'] as const) {
  test(`默寫中 ${event} 丟棄未完成筆跡，保留已完成的筆，可重新寫`,async()=>{
    const c=await open();let visibility='visible';
    Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>visibility});
    drag();pointer('pointerup');
    pointer('pointerdown',20,50,2);pointer('pointermove',80,50,2);
    expect(ink()).toEqual(['20,30 80,30','20,50 80,50']);
    if(event==='visibilitychange')visibility='hidden';
    act(()=> (event==='visibilitychange'?document:window).dispatchEvent(new Event(event)));
    visibility='visible';
    if(event==='pagehide')act(()=>window.dispatchEvent(new Event('pageshow')));
    if(event==='visibilitychange')act(()=>document.dispatchEvent(new Event('visibilitychange')));
    pointer('pointerup',80,50,2);
    expect(ink()).toEqual(['20,30 80,30']);
    expect(clear().disabled).toBe(false);
    pointer('pointerdown',20,70,3);pointer('pointermove',80,70,3);pointer('pointerup',80,70,3);
    expect(ink()).toEqual(['20,30 80,30','20,70 80,70']);
    click(submit());expect(c.onResult).toHaveBeenCalledTimes(1);
  });
}
test('隱藏狀態未收到通知，遲到筆跡起手不得存入',async()=>{
  const c=await open();Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
  drag();pointer('pointerup');expect(ink()).toHaveLength(0);expect(c.capture).not.toHaveBeenCalled();
});
test('已按下的筆在 hidden 狀態未收到通知即放開，不得提交',async()=>{
  const c=await open();drag();Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
  pointer('pointerup');expect(ink()).toHaveLength(0);
  Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});
  click(submit());expectReminder(c);
});
test('pagehide 後可見事件遲到，未 pageshow 前不能起筆',async()=>{
  const c=await open();act(()=>window.dispatchEvent(new Event('pagehide')));
  act(()=>document.dispatchEvent(new Event('visibilitychange')));
  drag();pointer('pointerup');expect(ink()).toHaveLength(0);expect(c.capture).not.toHaveBeenCalled();
  act(()=>window.dispatchEvent(new Event('pageshow')));
  drag();pointer('pointerup');expect(ink()).toHaveLength(1);
});
test('仍然可見的 visibilitychange 不打斷正常一筆',async()=>{
  await open();drag();act(()=>document.dispatchEvent(new Event('visibilitychange')));
  pointer('pointerup');expect(ink()).toEqual(['20,30 80,30']);
});
test('hidden 通知尚未送達的遲到移動也丟棄當筆，即使先恢復可見才放開',async()=>{
  await open();let visibility='visible';Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>visibility});
  drag();visibility='hidden';pointer('pointermove',90,30);visibility='visible';
  pointer('pointerup');expect(ink()).toHaveLength(0);
});
