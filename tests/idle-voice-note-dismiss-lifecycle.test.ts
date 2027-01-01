import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { emptyProgress } from '../src/progress/progress';
const voice = vi.hoisted(() => ({ taiwan: false }));
vi.mock('../src/art/Art', () => ({ Art: () => null, ArtStars: () => null }));
vi.mock('../src/components/CompanionBubble', () => ({ CompanionBubble: () => null, useCompanionLine: () => ({}) }));
vi.mock('../src/components/YuanyuanFigure', () => ({ abilityAction: () => 'idle' }));
vi.mock('../src/components/SupportPanel', () => ({ SupportPanel: () => null }));
vi.mock('../src/speech/say', () => ({ hasTaiwanVoice: () => voice.taiwan, say: vi.fn() }));
let dom: JSDOM | undefined, root: Root | undefined;
let synth: EventTarget;
let Home: typeof import('../src/screens/Home').Home;
const tick = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const note = () => document.querySelector('[data-testid="voice-first-note"]');
const signal = () => act(() => {synth.dispatchEvent(new dom!.window.Event('voiceschanged'));});
const dismiss = () => act(() => (document.querySelector('[data-testid="voice-note-dismiss"]') as HTMLButtonElement).click());
async function mount() {
  root = createRoot(document.getElementById('root')!);
  await act(async () => root!.render(React.createElement(Home,{
    index:{grades:[],versions:[]},progress:emptyProgress(),
    onOpenParent:vi.fn(), onOpenLesson:vi.fn(),onOpenSettings:vi.fn(),onOpenAbout:vi.fn(),onConfirmSupport:vi.fn(),
  })));
}
async function open(taiwan=false, seen=false, qa=false) {
  vi.resetModules(); voice.taiwan=taiwan;
  dom=new JSDOM('<div id="root"></div>',{url:qa?'https://example.test/?qa=1':'https://example.test/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
  for(const key of ['window','document','navigator','location','localStorage','HTMLElement','Element','Event','MouseEvent','requestAnimationFrame','cancelAnimationFrame']) {
    vi.stubGlobal(key,key==='window'?dom.window:(dom.window as any)[key]);
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  synth=new dom.window.EventTarget();
  Object.defineProperty(dom.window,'speechSynthesis',{value:synth,configurable:true});
  vi.useFakeTimers();
  if(seen)localStorage.setItem('bpmf-voice-note-seen','1');
  Home=(await import('../src/screens/Home')).Home;
  await mount();
}
afterEach(async()=>{
  if(root)await act(async()=>root!.unmount());
  dom?.window.close();vi.restoreAllMocks();vi.useRealTimers();vi.unstubAllGlobals();root=undefined;dom=undefined;
});
test('第一次沒有台灣語音正常顯示，按知道了可關閉',async()=>{
  await open();tick(800);expect(note()).not.toBeNull();
  dismiss();expect(note()).toBeNull();expect(localStorage.getItem('bpmf-voice-note-seen')).toBe('1');
});
test('關掉提示後，同頁延遲 voiceschanged 不會重開',async()=>{
  await open();tick(800);expect(note()).not.toBeNull();dismiss();
  signal();expect(note()).toBeNull();signal();expect(note()).toBeNull();
});
test('voiceschanged 提早顯示並關閉，800ms 的舊計時不得重開',async()=>{
  await open();signal();expect(note()).not.toBeNull();dismiss();
  tick(800);expect(note()).toBeNull();
});
test('儲存被拒絕仍能關閉，回首頁不因舊偵測重開',async()=>{
  await open();signal();expect(note()).not.toBeNull();
  vi.spyOn(dom!.window.Storage.prototype,'setItem').mockImplementation(()=>{throw new Error('storage denied');});
  dismiss();expect(note()).toBeNull();
  await act(async()=>root!.unmount());root=undefined;
  await mount();tick(800);signal();expect(note()).toBeNull();
});
test('已記住看過及聲音存在時不打擾',async()=>{
  await open(true);tick(800);signal();expect(note()).toBeNull();
  voice.taiwan=false;signal();expect(note()).not.toBeNull();
  dismiss();await act(async()=>root!.unmount());root=undefined;await mount();tick(800);signal();expect(note()).toBeNull();
});

test('回首頁時另一分頁已記住看過，不沿用上次顯示的快取',async()=>{
  await open();tick(800);expect(note()).not.toBeNull();
  await act(async()=>root!.unmount());root=undefined;
  localStorage.setItem('bpmf-voice-note-seen','1');
  await mount();expect(note()).toBeNull();
  signal();tick(800);expect(note()).toBeNull();
});

const recordOtherTabDismissal = () => {
  localStorage.setItem('bpmf-voice-note-seen','1');
};
test('另一分頁關閉提示時，已顯示的首頁立即隱藏，不需重掛',async()=>{
  await open();tick(800);expect(note()).not.toBeNull();
  recordOtherTabDismissal();
  act(()=>window.dispatchEvent(new dom!.window.StorageEvent('storage',{key:'bpmf-voice-note-seen',newValue:'1',storageArea:localStorage})));
  expect(note()).toBeNull();signal();expect(note()).toBeNull();
});
test('另一分頁先關閉提示，儲存事件延遲時首次800ms偵測不得顯示',async()=>{
  await open();recordOtherTabDismissal();
  tick(800);expect(note()).toBeNull();signal();expect(note()).toBeNull();
});
test('另一分頁關閉時未收到 storage，回前景立即隱藏現有提示',async()=>{
  await open();tick(800);expect(note()).not.toBeNull();
  recordOtherTabDismissal();
  act(()=>document.dispatchEvent(new dom!.window.Event('visibilitychange')));
  expect(note()).toBeNull();signal();expect(note()).toBeNull();
});
test('另一分頁關閉時未收到 storage，pageshow 恢復首頁即同步',async()=>{
  await open();tick(800);expect(note()).not.toBeNull();
  recordOtherTabDismissal();
  act(()=>window.dispatchEvent(new dom!.window.Event('pageshow')));
  expect(note()).toBeNull();
});

test('QA 語音提示看過狀態與正常模式隔離',async()=>{
  await open(false,true,true);
  tick(800);expect(note()).not.toBeNull();
  dismiss();expect(note()).toBeNull();
  expect(localStorage.getItem('bpmf-voice-note-seen-qa')).toBe('1');
  expect(localStorage.getItem('bpmf-voice-note-seen')).toBe('1');
  await act(async()=>root!.unmount());root=undefined;
  await mount();tick(800);signal();expect(note()).toBeNull();
});

test('QA 首次按知道了不能替正常模式記已看過',async()=>{
  await open(false,false,true);
  tick(800);expect(note()).not.toBeNull();dismiss();
  expect(localStorage.getItem('bpmf-voice-note-seen-qa')).toBe('1');
  expect(localStorage.getItem('bpmf-voice-note-seen')).toBeNull();
});
