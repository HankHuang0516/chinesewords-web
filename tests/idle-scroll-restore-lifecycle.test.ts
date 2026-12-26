import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useHashNavigation } from '../src/navigation/useHashNavigation';

vi.mock('../src/speech/say', () => ({ stopSaying: vi.fn() }));
let dom: JSDOM | undefined;
let root: Root | undefined;
let nav: ReturnType<typeof useHashNavigation<string>>;
let scroll = 0;
let maxScroll = 1500;
let scrollTo: ReturnType<typeof vi.fn>;
const tick = (ms: number) => act(() => vi.advanceTimersByTime(ms));
function Harness() {
  nav = useHashNavigation(() => location.hash, (hash: string) => hash, () => true);
  return React.createElement('main', null, nav.route);
}
async function open() {
  dom = new JSDOM('<div id="root"></div>', {url:'https://example.test/#/', virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
  for(const key of ['window','document','navigator','history','location','HTMLElement','Element','Event','PopStateEvent']) {
    vi.stubGlobal(key,key==='window'?dom.window:(dom.window as any)[key]);
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  vi.useFakeTimers();
  scroll=0; maxScroll=1500;
  Object.defineProperty(dom.window,'scrollY',{configurable:true,get:()=>scroll});
  Object.defineProperty(globalThis,'scrollY',{configurable:true,get:()=>scroll});
  scrollTo=vi.fn((_x:number,y:number)=>{scroll=Math.min(maxScroll,Math.max(0,y));});
  dom.window.scrollTo=scrollTo;
  root=createRoot(document.getElementById('root')!);
  await act(async()=>root!.render(React.createElement(Harness)));
}
function go(hash:string){act(()=>nav.go(hash));expect(document.querySelector('main')!.textContent).toBe(hash);}
function backTo(hash:string,state:unknown){
  act(()=>{history.replaceState(state,'',hash);window.dispatchEvent(new PopStateEvent('popstate',{state}));});
  expect(document.querySelector('main')!.textContent).toBe(hash);
}
async function startIncompleteRestore(){
  await open(); scroll=800; const home=history.state;
  go('#/map'); expect(scroll).toBe(0);
  maxScroll=100;
  backTo('#/',home);expect(scroll).toBe(100);expect(scrollTo).toHaveBeenLastCalledWith(0,800);
}
afterEach(async()=>{
  if(root)await act(async()=>root!.unmount());
  root=undefined;dom?.window.close();dom=undefined;vi.clearAllTimers();vi.useRealTimers();
  delete (globalThis as any).scrollY;vi.restoreAllMocks();vi.unstubAllGlobals();
});
test('返回頁面尚未長高時，舊捲動重試不可把下一頁拉到底',async()=>{
  await startIncompleteRestore();maxScroll=1400;go('#/settings');expect(scroll).toBe(0);
  tick(100);expect(scroll).toBe(0);
});
test('卸載導航元件後不再有舊捲動重試',async()=>{
  await startIncompleteRestore();await act(async()=>root!.unmount());root=undefined;
  scrollTo.mockClear();tick(300);expect(scrollTo).not.toHaveBeenCalled();
});
test('同一頁載入較慢時仍會恢復原捲動位置',async()=>{
  await startIncompleteRestore();tick(100);expect(scroll).toBe(100);
  maxScroll=1500;tick(50);expect(scroll).toBe(800);scrollTo.mockClear();tick(300);expect(scrollTo).not.toHaveBeenCalled();
});
test('一般返回時立即恢復，下一頁正常從頂部開始',async()=>{
  await open();scroll=720;const home=history.state;go('#/map');backTo('#/',home);expect(scroll).toBe(720);go('#/settings');tick(150);expect(scroll).toBe(0);
});
test('導航已提交但下一頁尚未渲染時，也不執行舊重試',async()=>{
  await startIncompleteRestore();maxScroll=1400;scrollTo.mockClear();
  let callsBeforeRender=0;
  act(()=>{nav.go('#/settings');vi.advanceTimersByTime(50);callsBeforeRender=scrollTo.mock.calls.length;});
  expect(callsBeforeRender).toBe(0);
  expect(document.querySelector('main')!.textContent).toBe('#/settings');
  expect(scroll).toBe(0);
});

// A bounded retry must yield when the user starts scrolling the returning page.
for (const type of ['wheel','touchstart','pointerdown','keydown'] as const) {
  test(`載入中的返回頁收到 ${type} 後不再搶走手動捲動`, async()=>{
    await startIncompleteRestore();
    act(()=>{
      const event = type==='keydown' ? new dom!.window.KeyboardEvent(type,{key:'PageUp'}) : new dom!.window.Event(type);
      window.dispatchEvent(event);
      scroll=40;
      window.dispatchEvent(new Event('scroll'));
    });
    maxScroll=1500;scrollTo.mockClear();
    tick(250);expect(scrollTo).not.toHaveBeenCalled();expect(scroll).toBe(40);
    const home=history.state;go('#/map');backTo('#/',home);expect(scroll).toBe(40);
  });
}
test('非捲動鍵不中斷同頁延遲恢復',async()=>{
  await startIncompleteRestore();
  act(()=>window.dispatchEvent(new dom!.window.KeyboardEvent('keydown',{key:'Tab'})));
  maxScroll=1500;tick(50);expect(scroll).toBe(800);
});

test('快速連點同一返回只送一次 traversal',async()=>{
  await open();go('#/lesson/k1-01');
  const spy=vi.spyOn(history,'go').mockImplementation(()=>{});
  act(()=>{nav.go('#/',{back:true});nav.go('#/',{back:true});});
  expect(spy).toHaveBeenCalledTimes(1);expect(spy).toHaveBeenCalledWith(-1);
});
test('落地後下一次正常返回不受鎖影響',async()=>{
  await open();const home=history.state;go('#/lesson/k1-01');
  const spy=vi.spyOn(history,'go').mockImplementation(()=>{});
  act(()=>nav.go('#/',{back:true}));backTo('#/',home);go('#/lesson/k1-02');
  act(()=>nav.go('#/',{back:true}));expect(spy).toHaveBeenCalledTimes(2);
});
test('瀏覽器未回報 traversal 時可超時恢復',async()=>{
  await open();go('#/lesson/k1-01');
  const spy=vi.spyOn(history,'go').mockImplementation(()=>{});
  act(()=>{nav.go('#/',{back:true});nav.go('#/',{back:true});});
  expect(spy).toHaveBeenCalledTimes(1);tick(1100);act(()=>nav.go('#/',{back:true}));
  expect(spy).toHaveBeenCalledTimes(2);
});
test('backOne 與指定返回共用防重入',async()=>{
  await open();go('#/lesson/k1-01');
  const spy=vi.spyOn(history,'go').mockImplementation(()=>{});
  const nativeBack=vi.spyOn(history,'back').mockImplementation(()=>{});
  act(()=>{nav.backOne('#/');nav.backOne('#/');nav.go('#/',{back:true});});
  expect(spy.mock.calls.length+nativeBack.mock.calls.length).toBe(1);
});

test('封閉歷史的同頁落地仍解除返回鎖並允許下一次操作',async()=>{
  await open();go('#/map');const map=history.state;go('#/stroke');
  const spy=vi.spyOn(history,'go').mockImplementation(()=>{});
  act(()=>nav.go('#/map',{back:true,seal:true}));backTo('#/map',map);
  expect(history.state.chinesewordsNav.index).toBe(2);
  act(()=>{nav.go('#/settings',{back:true,seal:true});nav.go('#/settings',{back:true,seal:true});});
  // A sealed pair is retargeted from its older, same-hash entry.
  act(()=>{history.replaceState(map,'','#/map');window.dispatchEvent(new PopStateEvent('popstate',{state:map}));});
  expect(document.querySelector('main')!.textContent).toBe('#/settings');
  expect(spy).toHaveBeenCalledTimes(2);
  go('#/about');
});

test('history.go 丟例外時同一按鈕可再送合法返回',async()=>{
  await open();const home=history.state;go('#/map');
  const spy=vi.spyOn(history,'go').mockImplementationOnce(()=>{throw new Error('traversal failed');}).mockImplementation(()=>{});
  act(()=>nav.go('#/',{back:true,seal:true}));
  act(()=>nav.go('#/',{back:true}));
  expect(spy).toHaveBeenCalledTimes(2);backTo('#/',home);
  go('#/settings');
});
