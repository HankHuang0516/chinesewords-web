import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { TileBoard } from '../src/components/TileBoard';

vi.mock('../src/speech/say', () => ({ sayFeedback: vi.fn(), stopSaying: vi.fn() }));
let dom: JSDOM | undefined;
let root: Root | undefined;
let sideways=false;const listeners=new Set<()=>void>();
const rotate=(v:boolean)=>act(()=>{sideways=v;listeners.forEach(f=>f());});
const slots = [{ c: '甲', z: null }];
const tiles = ['甲','乙'].map((c,i)=>({id:String(i),item:{c,z:null},rotate:0}));
const correct = () => document.querySelector('[data-char="甲"]')!;
const wrong = () => document.querySelector('[data-char="乙"]')!;
const slot = () => document.querySelector('[data-testid="slot"]')!;
const floating = () => document.querySelector<HTMLElement>('.tile-floating');
const filled = () => slot().getAttribute('data-filled');

async function open(testSlots = slots) {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/', virtualConsole: new VirtualConsole(), pretendToBeVisual: true });
  for (const key of ['window','document','navigator','location','localStorage','HTMLElement','Element','Event','MouseEvent']) vi.stubGlobal(key,key==='window'?dom.window:(dom.window as any)[key]);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  vi.useFakeTimers();
  sideways=false;listeners.clear();dom.window.matchMedia=(q:string)=>({get matches(){return sideways&&q.includes('landscape');},addEventListener:(_e:string,f:()=>void)=>listeners.add(f),removeEventListener:(_e:string,f:()=>void)=>listeners.delete(f)}) as unknown as MediaQueryList;
  const onComplete=vi.fn(),onWrong=vi.fn(()=>true);
  root=createRoot(document.getElementById('root')!);
  await act(async()=>root!.render(React.createElement(TileBoard,{slots:testSlots,tiles,onComplete,onWrong})));
  vi.spyOn(slot(),'getBoundingClientRect').mockReturnValue({x:100,y:100,left:100,right:180,top:100,bottom:180,width:80,height:80,toJSON:()=>({})});
  return {onComplete,onWrong};
}
function pointer(target:EventTarget,type:string,x=10,y=10,id=1,primary=true,button=0){
  const event=new dom!.window.MouseEvent(type,{bubbles:true,clientX:x,clientY:y,button});
  Object.defineProperties(event,{pointerId:{value:id},isPrimary:{value:primary},pointerType:{value:'touch'}});
  act(()=>target.dispatchEvent(event));
}
const tick=()=>act(()=>vi.advanceTimersByTime(600));
afterEach(async()=>{
  if(root)await act(async()=>root!.unmount());
  dom?.window.close(); vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals();root=undefined;dom=undefined;
});

test('拖曳時橫放再轉直，遲到放開不能答題；新手勢才可完成',async()=>{const c=await open();pointer(correct(),'pointerdown');expect(floating()).not.toBeNull();rotate(true);rotate(false);pointer(window,'pointerup',140,140);tick();expect(filled()).toBe('false');expect(c.onComplete).not.toHaveBeenCalled();pointer(correct(),'pointerdown',10,10,2);pointer(window,'pointerup',140,140,2);tick();expect(filled()).toBe('true');expect(c.onComplete).toHaveBeenCalledTimes(1);});
test('已橫放但媒體事件延遲，主指標放開不能判題',async()=>{const c=await open();pointer(wrong(),'pointerdown');sideways=true;pointer(window,'pointerup',140,140);tick();expect(c.onWrong).not.toHaveBeenCalled();expect(floating()).toBeNull();});
test('轉直提示仍開著時遲到放開不能判題',async()=>{const c=await open();pointer(correct(),'pointerdown');const d=document.createElement('dialog');d.className='orientation-notice';d.open=true;document.body.append(d);pointer(window,'pointerup',140,140);tick();expect(filled()).toBe('false');expect(c.onComplete).not.toHaveBeenCalled();});
test('直放一般拖曳仍可答題',async()=>{const c=await open();pointer(correct(),'pointerdown');pointer(window,'pointerup',140,140);tick();expect(filled()).toBe('true');expect(c.onComplete).toHaveBeenCalledTimes(1);});
