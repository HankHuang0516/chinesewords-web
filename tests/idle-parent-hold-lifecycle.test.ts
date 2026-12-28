import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Home } from '../src/screens/Home';
import { emptyProgress } from '../src/progress/progress';

vi.mock('../src/art/Art', () => ({ Art: () => null, ArtStars: () => null }));
vi.mock('../src/components/CompanionStage', () => ({ CompanionStage: () => null }));
vi.mock('../src/components/ParentHoldGate', () => ({ ParentHoldGate: () => React.createElement('div', null, '請爸爸媽媽長按 2 秒') }));
vi.mock('../src/speech/voice-library', () => ({ hasVivianVoice: async () => true }));

vi.mock('../src/components/SupportPanel', () => ({ SupportPanel: () => null }));
vi.mock('../src/speech/say', () => ({ hasTaiwanVoice: () => true, say: vi.fn() }));

let dom: JSDOM | undefined;
let root: Root | undefined;
const tick = (ms: number) => act(() => vi.advanceTimersByTime(ms));
async function open() {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/', virtualConsole: new VirtualConsole(), pretendToBeVisual: true });
  for (const key of ['window','document','navigator','localStorage','HTMLElement','Element','Event','MouseEvent','requestAnimationFrame','cancelAnimationFrame']) {
    vi.stubGlobal(key,key==='window'?dom.window:(dom.window as any)[key]);
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  vi.useFakeTimers();
  localStorage.setItem('chinesewords-voice-note-seen','1');
  const onOpenParent = vi.fn();
  root = createRoot(document.getElementById('root')!);
  await act(async()=>root!.render(React.createElement(Home,{
    index:{grades:[],versions:[]} as any,progress:emptyProgress(),onOpenParent,
    onOpenLesson:vi.fn(),onOpenLockedGrade:vi.fn(),onOpenSettings:vi.fn(),onOpenAbout:vi.fn(),onConfirmSupport:vi.fn(),
  })));
  return onOpenParent;
}
function pointer(type:string, button=0, isPrimary=true, pointerId=1) {
  const event=new dom!.window.MouseEvent(type,{bubbles:true,button,relatedTarget:null});
  Object.defineProperties(event,{isPrimary:{value:isPrimary},pointerId:{value:pointerId},pointerType:{value:'touch'}});
  act(()=>document.querySelector('[data-testid="btn-parent"]')!.dispatchEvent(event));
}
afterEach(async()=>{
  if(root)await act(async()=>root!.unmount());
  dom?.window.close();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  root=undefined;dom=undefined;
});
test('右鍵按住不應進入家長頁',async()=>{
  const enter=await open();pointer('pointerdown',2);tick(2200);expect(enter).not.toHaveBeenCalled();
});
test('次要觸控指標不應啟動家長長按',async()=>{
  const enter=await open();pointer('pointerdown',0,false,2);tick(2200);expect(enter).not.toHaveBeenCalled();
});
test('pointercancel 中斷後不可誤進家長頁',async()=>{
  const enter=await open();pointer('pointerdown');tick(300);pointer('pointercancel');tick(2200);expect(enter).not.toHaveBeenCalled();
});
test('離開首頁未鬆手須取消舊定時器',async()=>{
  const enter=await open();pointer('pointerdown');tick(300);await act(async()=>root!.unmount());root=undefined;tick(2200);expect(enter).not.toHaveBeenCalled();
});
test('正常主要按鈕連續按住恰好兩秒才進入一次',async()=>{
  const enter=await open();pointer('pointerdown');tick(1999);expect(enter).not.toHaveBeenCalled();tick(1);expect(enter).toHaveBeenCalledTimes(1);tick(2200);expect(enter).toHaveBeenCalledTimes(1);
});
test('短按鬆開只顯示提示，後續不開家長頁',async()=>{
  const enter=await open();pointer('pointerdown');tick(200);pointer('pointerup');expect(document.body.textContent).toContain('請爸爸媽媽長按 2 秒');tick(2200);expect(enter).not.toHaveBeenCalled();
});
test('指標離開按鈕後，不開家長頁',async()=>{
  const enter=await open();pointer('pointerdown');tick(300);pointer('pointerout');tick(2200);expect(enter).not.toHaveBeenCalled();
});
test('另一個指標開始按住不可遺留舊計時器，取消原指標後不開啟',async()=>{
  const enter=await open();pointer('pointerdown');tick(200);pointer('pointerdown',0,false,2);pointer('pointercancel');tick(2200);expect(enter).not.toHaveBeenCalled();
});
const holding = () => document.querySelector('[data-testid="btn-parent"]')?.classList.contains('holding');
const lifecycle = (type:string) => act(()=>window.dispatchEvent(new dom!.window.Event(type)));
const visible = (state:'visible'|'hidden') => {
  Object.defineProperty(document,'visibilityState',{configurable:true,value:state});
  act(()=>document.dispatchEvent(new dom!.window.Event('visibilitychange')));
};
test('家長長按途中 pagehide，回頁也不補進，重新長按可正常進入',async()=>{
  const enter=await open();pointer('pointerdown');tick(300);expect(holding()).toBe(true);
  lifecycle('pagehide');tick(2200);lifecycle('pageshow');expect(enter).not.toHaveBeenCalled();expect(holding()).toBe(false);
  pointer('pointerdown');tick(1999);expect(enter).not.toHaveBeenCalled();tick(1);expect(enter).toHaveBeenCalledTimes(1);
});
test('家長長按中切到背景時立刻取消，回原頁不補進',async()=>{
  const enter=await open();pointer('pointerdown');tick(300);visible('hidden');tick(2200);visible('visible');
  expect(enter).not.toHaveBeenCalled();expect(holding()).toBe(false);
});
test('家長長按中視窗失焦不應自動進入',async()=>{
  const enter=await open();pointer('pointerdown');tick(300);lifecycle('blur');tick(2200);expect(enter).not.toHaveBeenCalled();expect(holding()).toBe(false);
});
test('家長長按中指標捕獲遺失，不應自動進入',async()=>{
  const enter=await open();pointer('pointerdown');tick(300);pointer('lostpointercapture');tick(2200);expect(enter).not.toHaveBeenCalled();expect(holding()).toBe(false);
});
test('背景分頁延遲派送的家長按下事件不可啟動長按',async()=>{
  const enter=await open();visible('hidden');pointer('pointerdown');tick(2200);visible('visible');expect(enter).not.toHaveBeenCalled();expect(holding()).toBe(false);
});

test('pagehide 後仍 visible，pageshow 前遲到按下不可啟動家長長按', async()=>{
  const enter=await open();lifecycle('pagehide');
  pointer('pointerdown');expect(holding()).toBe(false);tick(2200);
  expect(enter).not.toHaveBeenCalled();
  lifecycle('pageshow');pointer('pointerdown');tick(2000);
  expect(enter).toHaveBeenCalledTimes(1);
});
test('長按到期時已 hidden 但通知未送達，不得開家長頁', async()=>{
  const enter=await open();pointer('pointerdown');tick(1999);
  Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
  tick(1);expect(enter).not.toHaveBeenCalled();expect(holding()).toBe(false);
  Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});
  pointer('pointerdown');tick(2000);expect(enter).toHaveBeenCalledTimes(1);
});
test('pageshow 恢復後正常按住兩秒，visible 通知不打斷',async()=>{
  const enter=await open();lifecycle('pagehide');lifecycle('pageshow');pointer('pointerdown');tick(1000);
  visible('visible');tick(999);expect(enter).not.toHaveBeenCalled();tick(1);expect(enter).toHaveBeenCalledTimes(1);
});
