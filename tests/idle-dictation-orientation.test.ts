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
let sideways=false;
const listeners=new Set<()=>void>();
function rotate(value:boolean){sideways=value;act(()=>listeners.forEach(f=>f()));}
const board = () => document.querySelector<HTMLElement>('[data-testid="dictation-board"]')!;
const submit = () => document.querySelector<HTMLButtonElement>('[data-testid="btn-dictation-submit"]')!;
const ink = () => [...board().querySelectorAll('polyline')].map(p => p.getAttribute('points'));
async function open() {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/', virtualConsole: new VirtualConsole(), pretendToBeVisual: true });
  for (const key of ['window','document','navigator','location','localStorage','HTMLElement','Element','Event','MouseEvent']) vi.stubGlobal(key,key==='window'?dom.window:(dom.window as any)[key]);
  sideways=false;listeners.clear();
  dom.window.matchMedia=(q:string)=>({get matches(){return sideways&&q.includes('landscape')},addEventListener:(_e:string,f:()=>void)=>listeners.add(f),removeEventListener:(_e:string,f:()=>void)=>listeners.delete(f)}) as unknown as MediaQueryList;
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

test('轉直後舊筆不得存入，保留已完成的筆且新筆可計分',async()=>{
 const c=await open();drag();pointer('pointerup');pointer('pointerdown',20,50,2);pointer('pointermove',80,50,2);
 rotate(true);rotate(false);pointer('pointerup',80,50,2);
 expect(ink()).toEqual(['20,30 80,30']);
 pointer('pointerdown',20,70,3);pointer('pointermove',80,70,3);pointer('pointerup',80,70,3);
 expect(ink()).toEqual(['20,30 80,30','20,70 80,70']);click(submit());expect(c.onResult).toHaveBeenCalledTimes(1);
});
test('未收到橫放事件的遲到起筆不得存入',async()=>{
 const c=await open();sideways=true;drag();sideways=false;pointer('pointerup');expect(ink()).toHaveLength(0);expect(c.capture).not.toHaveBeenCalled();click(submit());expectReminder(c);
});
test('未收到橫放事件的遲到移動中斷舊筆',async()=>{
 const c=await open();drag();sideways=true;pointer('pointermove',90,30);sideways=false;pointer('pointerup');expect(ink()).toHaveLength(0);click(submit());expectReminder(c);
});
test('未收到橫放事件的遲到放開不得存入',async()=>{
 const c=await open();drag();sideways=true;pointer('pointerup');sideways=false;expect(ink()).toHaveLength(0);click(submit());expectReminder(c);
});
test('轉直提示未關閉時不可起筆',async()=>{
 const c=await open();const d=document.createElement('dialog');d.className='orientation-notice';d.open=true;document.body.append(d);
 drag();d.open=false;pointer('pointerup');expect(ink()).toHaveLength(0);expect(c.capture).not.toHaveBeenCalled();
});
test('轉直提示未關閉時舊筆不得放開提交',async()=>{
 const c=await open();drag();const d=document.createElement('dialog');d.className='orientation-notice';d.open=true;document.body.append(d);
 pointer('pointerup');d.open=false;expect(ink()).toHaveLength(0);click(submit());expectReminder(c);
});
test('直放媒體事件不會中斷正常筆跡',async()=>{
 const c=await open();drag();rotate(false);pointer('pointerup');expect(ink()).toEqual(['20,30 80,30']);expect(c.capture).toHaveBeenCalledWith(1);click(submit());expect(c.onResult).toHaveBeenCalledTimes(1);
});
