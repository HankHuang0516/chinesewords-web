import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { stopSaying } from '../src/speech/say';
import { useHashNavigation } from '../src/navigation/useHashNavigation';

vi.mock('../src/speech/say', () => ({ stopSaying: vi.fn() }));
let dom: JSDOM | undefined;
let root: Root | undefined;
let nav: ReturnType<typeof useHashNavigation<string>>;
let sideways=false;
let scroll = 0;
let maxScroll = 1500;
let scrollTo: ReturnType<typeof vi.fn>;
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
  sideways=false; vi.clearAllMocks();
  dom.window.matchMedia=(query:string)=>({get matches(){return sideways&&query.includes('landscape');},addEventListener(){},removeEventListener(){}}) as unknown as MediaQueryList;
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
afterEach(async()=>{
  if(root)await act(async()=>root!.unmount());
  root=undefined;dom?.window.close();dom=undefined;vi.clearAllTimers();vi.useRealTimers();
  delete (globalThis as any).scrollY;vi.restoreAllMocks();vi.unstubAllGlobals();
});

function modal(){const dialog=document.createElement('dialog');dialog.className='orientation-notice';dialog.open=true;document.body.append(dialog);return dialog;}
test('橫放時路由前進不得停止轉直提示',async()=>{await open();sideways=true;modal();go('#/settings');expect(stopSaying).not.toHaveBeenCalled();});
test('橫放時瀏覽器返回不得停止轉直提示',async()=>{await open();const home=history.state;go('#/settings');vi.mocked(stopSaying).mockClear();sideways=true;modal();backTo('#/',home);expect(stopSaying).not.toHaveBeenCalled();});
test('媒體轉直但提示仍開著時路由不得停止提示',async()=>{await open();const d=modal();go('#/settings');expect(stopSaying).not.toHaveBeenCalled();d.open=false;go('#/about');expect(stopSaying).toHaveBeenCalledTimes(1);});
test('媒體已橫放但視窗未掛載，路由不得停止提示',async()=>{await open();sideways=true;go('#/settings');expect(stopSaying).not.toHaveBeenCalled();});
test('直放正常前進與返回仍停止既有音訊',async()=>{await open();const home=history.state;go('#/settings');backTo('#/',home);expect(stopSaying).toHaveBeenCalledTimes(2);});
