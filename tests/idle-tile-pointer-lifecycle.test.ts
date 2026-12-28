import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { TileBoard } from '../src/components/TileBoard';

vi.mock('../src/speech/say', () => ({ sayFeedback: vi.fn(), stopSaying: vi.fn() }));
let dom: JSDOM | undefined;
let root: Root | undefined;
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
test('主指標取消時清除浮動字卡，遲到的放開不答題',async()=>{
  const c=await open();pointer(correct(),'pointerdown');expect(floating()).not.toBeNull();
  pointer(window,'pointercancel');expect(floating()).toBeNull();pointer(window,'pointerup',140,140);tick();
  expect(filled()).toBe('false');expect(c.onComplete).not.toHaveBeenCalled();expect(c.onWrong).not.toHaveBeenCalled();
});
test('其他指標放開不結束主指標拖曳，也不答題',async()=>{
  const c=await open();pointer(correct(),'pointerdown');pointer(window,'pointerup',140,140,2,false);tick();
  expect(filled()).toBe('false');expect(floating()).not.toBeNull();expect(c.onComplete).not.toHaveBeenCalled();
});
test('其他指標移動不拖走主指標字卡',async()=>{
  await open();pointer(correct(),'pointerdown');pointer(window,'pointermove',150,150,2,false);
  expect(floating()?.style.left).toBe('10px');
});
test('次要指標開始拖曳不可蓋掉主要字卡',async()=>{
  const c=await open();pointer(correct(),'pointerdown');pointer(wrong(),'pointerdown',20,20,2,false);
  pointer(window,'pointerup',140,140);tick();expect(filled()).toBe('true');expect(c.onWrong).not.toHaveBeenCalled();
});
test('次要指標取消不可取消主要拖曳',async()=>{
  const c=await open();pointer(correct(),'pointerdown');pointer(window,'pointercancel',10,10,2,false);
  expect(floating()).not.toBeNull();pointer(window,'pointerup',140,140);tick();expect(c.onComplete).toHaveBeenCalledTimes(1);
});
test('右鍵拖曳不會答題',async()=>{
  const c=await open();pointer(correct(),'pointerdown',10,10,1,true,2);pointer(window,'pointerup',140,140,1,true,2);tick();
  expect(filled()).toBe('false');expect(floating()).toBeNull();expect(c.onComplete).not.toHaveBeenCalled();
});
test('次要指標單獨按住不可開始拖曳',async()=>{
  await open();pointer(correct(),'pointerdown',10,10,2,false);expect(floating()).toBeNull();
});
test('正常主指標拖曳正確只完成一次',async()=>{
  const c=await open();pointer(correct(),'pointerdown');pointer(window,'pointermove',140,140);expect(floating()?.style.left).toBe('140px');pointer(window,'pointerup',140,140);tick();expect(filled()).toBe('true');expect(c.onComplete).toHaveBeenCalledTimes(1);
});
test('正常輕點選字卡，再輕點空格可完成',async()=>{
  const c=await open();pointer(correct(),'pointerdown');pointer(window,'pointerup');tick();expect(filled()).toBe('true');expect(c.onComplete).toHaveBeenCalledTimes(1);
});
test('主要指標放錯仍回報一次錯誤',async()=>{
  const c=await open();pointer(wrong(),'pointerdown');pointer(window,'pointerup',140,140);tick();expect(filled()).toBe('false');expect(c.onWrong).toHaveBeenCalledWith('乙',0,null);expect(c.onWrong).toHaveBeenCalledTimes(1);
});
test('選取字卡後，次要觸點不能填空格',async()=>{
  const c=await open();pointer(correct(),'pointerdown',10,10,2,false);pointer(window,'pointerup',10,10,2,false);tick();expect(filled()).toBe('false');expect(c.onComplete).not.toHaveBeenCalled();
});

test('同一張錯卡再次放錯：上一輪返回計時不可提前隱藏新動畫', async()=>{
  const c=await open();
  pointer(wrong(),'pointerdown');pointer(window,'pointerup',140,140);
  expect(document.querySelector('[data-testid="tile-returning"]')).not.toBeNull();
  act(()=>vi.advanceTimersByTime(500));
  pointer(wrong(),'pointerdown');pointer(window,'pointerup',140,140);
  expect(c.onWrong).toHaveBeenCalledTimes(2);
  act(()=>vi.advanceTimersByTime(450));
  const returning=!!document.querySelector('[data-testid="tile-returning"]');
  console.log('舊950ms到期後、新動畫才450ms，仍顯示',returning);
  expect(returning).toBe(true);
  act(()=>vi.advanceTimersByTime(500));
  expect(document.querySelector('[data-testid="tile-returning"]')).toBeNull();
});

test('同一張錯卡再放錯：舊動畫幀不得提早啟動第二輪', async()=>{
  await open();
  const frames: FrameRequestCallback[]=[];
  vi.stubGlobal('requestAnimationFrame',(cb:FrameRequestCallback)=>frames.push(cb));
  const frame=()=>act(()=>frames.shift()!(0));
  pointer(wrong(),'pointerdown');pointer(window,'pointerup',140,140);
  frame(); // first return's second frame has been queued, not run
  pointer(wrong(),'pointerdown');pointer(window,'pointerup',140,140);
  expect(floating()?.style.left).toBe('140px');
  frame(); // stale second frame from the first return
  console.log('舊動畫幀後新卡起點',floating()?.style.left);
  expect(floating()?.style.left).toBe('140px');
  frame(); frame(); // second return's own frames
  expect(floating()?.style.left).toBe('0px');
});

for (const event of ['blur','pagehide','visibilitychange'] as const) {
  test(`拖曳中 ${event} 取消舊手勢，遲到的放開不判題且可重新操作`, async () => {
    const c = await open();
    let visibility = 'visible';
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility });
    pointer(wrong(), 'pointerdown');
    expect(floating()).not.toBeNull();
    if (event === 'visibilitychange') visibility = 'hidden';
    act(() => (event === 'visibilitychange' ? document : window).dispatchEvent(new Event(event)));
    // The old pointer may be released after the tab was restored.
    visibility = 'visible';
    if (event === 'pagehide') act(() => window.dispatchEvent(new Event('pageshow')));
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    pointer(window, 'pointerup', 140, 140);
    tick();
    expect(floating()).toBeNull();
    expect(filled()).toBe('false');
    expect(c.onWrong).not.toHaveBeenCalled();
    expect(c.onComplete).not.toHaveBeenCalled();
    pointer(correct(), 'pointerdown', 10, 10, 2);
    pointer(window, 'pointerup', 140, 140, 2);
    tick();
    expect(filled()).toBe('true');
    expect(c.onComplete).toHaveBeenCalledTimes(1);
  });
}

test('頁面已隱藏時遲到的按下放開不得答題', async () => {
  const c = await open();
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
  pointer(correct(), 'pointerdown');
  pointer(window, 'pointerup', 140, 140);
  tick();
  expect(filled()).toBe('false');
  expect(floating()).toBeNull();
  expect(c.onComplete).not.toHaveBeenCalled();
});

test('仍然可見的 visibilitychange 不取消正常字卡手勢', async () => {
  const c = await open();
  pointer(correct(), 'pointerdown');
  act(() => document.dispatchEvent(new Event('visibilitychange')));
  pointer(window, 'pointerup', 140, 140);
  tick();
  expect(filled()).toBe('true');
  expect(c.onComplete).toHaveBeenCalledTimes(1);
});

test('隱藏頁面收到遲到的空格按下，不可把先前選取的字卡填入', async () => {
  const c = await open([{ c: '甲', z: null }, { c: '乙', z: null }]);
  pointer(correct(), 'pointerdown');
  pointer(window, 'pointerup');
  expect(correct().classList.contains('tile-selected')).toBe(true);
  let visibility = 'hidden';
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility });
  pointer(slot(), 'pointerdown', 140, 140);
  expect(filled()).toBe('false');
  expect(c.onWrong).not.toHaveBeenCalled();
  visibility = 'visible';
  pointer(slot(), 'pointerdown', 140, 140);
  expect(filled()).toBe('true');
});

test('pagehide 到 pageshow 前，即使仍 visible 也不可開始新拖曳', async () => {
  const c = await open();
  act(() => window.dispatchEvent(new Event('pagehide')));
  act(() => document.dispatchEvent(new Event('visibilitychange')));
  pointer(wrong(), 'pointerdown');
  expect(floating()).toBeNull();
  pointer(window, 'pointerup', 140, 140);
  tick();
  expect(c.onWrong).not.toHaveBeenCalled();
  expect(c.onComplete).not.toHaveBeenCalled();
  expect(floating()).toBeNull();
  act(() => window.dispatchEvent(new Event('pageshow')));
  pointer(correct(), 'pointerdown');
  pointer(window, 'pointerup', 140, 140);
  tick();
  expect(filled()).toBe('true');
  expect(c.onComplete).toHaveBeenCalledTimes(1);
});

test('pagehide 到 pageshow 前不可把已選取字卡填入空格', async () => {
  const c = await open([{ c: '甲', z: null }, { c: '乙', z: null }]);
  pointer(correct(), 'pointerdown');
  pointer(window, 'pointerup');
  expect(correct().classList.contains('tile-selected')).toBe(true);
  act(() => window.dispatchEvent(new Event('pagehide')));
  pointer(slot(), 'pointerdown', 140, 140);
  expect(filled()).toBe('false');
  expect(c.onWrong).not.toHaveBeenCalled();
  act(() => window.dispatchEvent(new Event('pageshow')));
  pointer(slot(), 'pointerdown', 140, 140);
  expect(filled()).toBe('true');
});

test('hidden 已成立但事件延後時，遲到放開不得完成字卡', async () => {
  const c = await open();
  pointer(correct(), 'pointerdown');
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
  pointer(window, 'pointerup', 140, 140);
  tick();
  expect(filled()).toBe('false');
  expect(c.onComplete).not.toHaveBeenCalled();
});

test('hidden 已成立但事件延後時，遲到移動取消手勢；回前景也不完成', async () => {
  const c = await open();
  pointer(wrong(), 'pointerdown');
  let visibility = 'hidden';
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility });
  pointer(window, 'pointermove', 140, 140);
  expect(floating()).toBeNull();
  visibility = 'visible';
  pointer(window, 'pointerup', 140, 140);
  tick();
  expect(c.onWrong).not.toHaveBeenCalled();
  expect(c.onComplete).not.toHaveBeenCalled();
});

test('完成 pageshow 後正常拖曳，且錯誤只記一次', async () => {
  const c = await open();
  act(() => window.dispatchEvent(new Event('pagehide')));
  act(() => window.dispatchEvent(new Event('pageshow')));
  pointer(wrong(), 'pointerdown');
  pointer(window, 'pointerup', 140, 140);
  tick();
  expect(c.onWrong).toHaveBeenCalledTimes(1);
  pointer(correct(), 'pointerdown');
  pointer(window, 'pointerup', 140, 140);
  tick();
  expect(c.onComplete).toHaveBeenCalledTimes(1);
});

for(const tile of ['correct','wrong'] as const)test(`字卡 ${tile} 主指標失去捕捉時取消舊拖曳，遲到放開不判題`,async()=>{
 const c=await open();const card=tile==='correct'?correct():wrong();
 pointer(card,'pointerdown',10,10);pointer(window,'pointermove',140,140);expect(floating()).not.toBeNull();
 pointer(card,'lostpointercapture',140,140);
 expect.soft(floating()).toBeNull();
 pointer(window,'pointerup',140,140);tick();
 expect.soft(filled()).toBe('false');expect.soft(c.onComplete).not.toHaveBeenCalled();expect.soft(c.onWrong).not.toHaveBeenCalled();
 pointer(correct(),'pointerdown',10,10,2);pointer(window,'pointerup',140,140,2);tick();
 expect(filled()).toBe('true');expect(c.onComplete).toHaveBeenCalledTimes(1);
});
test('別的指標失去捕捉不取消仍有效的主要拖曳',async()=>{
 const c=await open();pointer(correct(),'pointerdown',10,10);
 pointer(wrong(),'lostpointercapture',140,140,2,false);
 expect(floating()).not.toBeNull();pointer(window,'pointerup',140,140);tick();
 expect(filled()).toBe('true');expect(c.onComplete).toHaveBeenCalledTimes(1);
});
test('結束拖曳後移除失去捕捉監聽，不殘留舊手勢回呼',async()=>{
 const c=await open();
 const add=vi.spyOn(window,'addEventListener'),remove=vi.spyOn(window,'removeEventListener');
 pointer(correct(),'pointerdown');
 const listener=add.mock.calls.find(([name])=>name==='lostpointercapture')?.[1];expect(listener).toBeDefined();
 pointer(window,'pointerup',140,140);tick();
 expect(remove).toHaveBeenCalledWith('lostpointercapture',listener);
 expect(filled()).toBe('true');expect(c.onComplete).toHaveBeenCalledTimes(1);
});
