import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../src/App';
import { emptyProgress, PROGRESS_KEY } from '../src/progress/progress';
import { localDateKey } from '../src/companions/rest';
vi.mock('../src/data/load',()=>({loadIndex:async()=>({grades:[],versions:[]}),loadLesson:async()=>{throw Error('not needed');}}));
vi.mock('../src/art/Art',()=>({Art:()=>null,ArtStars:()=>null,ScreenBg:()=>null}));
vi.mock('../src/screens/Home',()=>({Home:()=>React.createElement('main',{'data-testid':'home'},'首頁')}));
vi.mock('../src/screens/Settings',()=>({Settings:()=>React.createElement('main',{'data-testid':'settings'},'設定')}));
vi.mock('../src/components/YuanyuanFigure',()=>({YuanyuanFigure:()=>null}));
vi.mock('../src/progress/foreground-time',()=>({trackForegroundTime:()=>()=>{}}));
vi.mock('../src/speech/say',()=>({stopSaying:vi.fn(),unlockSpeech:vi.fn(),sayCompanionLine:vi.fn(),say:vi.fn(),sayFeedback:vi.fn(),sayRestLine:vi.fn()}));
let dom:JSDOM|undefined,root:Root|undefined;
let visible=true;
const change=async(v:boolean,event='visibilitychange',updateDOM=true)=>act(async()=>{if(updateDOM)visible=v;(event==='visibilitychange'?document:window).dispatchEvent(new dom!.window.Event(event));});
const marker=()=>JSON.parse(localStorage.getItem(PROGRESS_KEY)||'{}').restRemindedOn;
const banner=()=>document.querySelector('[data-testid="rest-banner"]');
const step=async(ms:number)=>act(async()=>{vi.advanceTimersByTime(ms);});
const key=()=>act(()=>window.dispatchEvent(new dom!.window.KeyboardEvent('keydown',{key:'a'})));
async function open(hash='#/settings',time='2026-12-27T10:00:00'){
 vi.useFakeTimers({toFake:["Date","performance","setTimeout","clearTimeout","setInterval","clearInterval"]});vi.setSystemTime(new Date(time));
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/'+hash,virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
 for(const k of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent','StorageEvent','scrollY'])vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('requestAnimationFrame',(fn:FrameRequestCallback)=>setTimeout(()=>fn(16),16));
 vi.stubGlobal('cancelAnimationFrame',(id:number)=>clearTimeout(id));dom.window.scrollTo=()=>{};
 visible=true;Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>visible?'visible':'hidden'});
 root=createRoot(document.getElementById('root')!);await act(async()=>root!.render(React.createElement(App)));
 await step(5000);key();
}
async function play(seconds:number){while(seconds>0){key();const n=Math.min(50,seconds);await step(n*1000);seconds-=n;}}
async function home(){await act(async()=>{history.replaceState(null,'','#/');window.dispatchEvent(new dom!.window.HashChangeEvent('hashchange'));});expect(document.querySelector('[data-testid="home"]')).not.toBeNull();}
async function otherTabReminded(notify=true,date=localDateKey(new Date())){
 const p={...emptyProgress(),restRemindedOn:date};const v=JSON.stringify(p);localStorage.setItem(PROGRESS_KEY,v);
 if(notify)await act(async()=>window.dispatchEvent(new dom!.window.StorageEvent('storage',{key:PROGRESS_KEY,newValue:v,storageArea:localStorage})));
}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();root=undefined;dom=undefined;vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals();});


test('設定頁滿門檻回首頁立即切背景，背景不顯示不寫今日記號，回來才提醒',async()=>{
 await open();await play(720);expect(banner()).toBeNull();await home();await change(false);await step(20000);
 expect(banner()).toBeNull();expect(marker()).toBeUndefined();await change(true);await step(5000);expect(banner()).not.toBeNull();expect(marker()).toBe(localDateKey(new Date()));
});
test('pagehide 先到、visibilityState仍visible，待提醒不消耗直到 pageshow',async()=>{
 await open();await play(720);await home();await change(false,'pagehide',false);await step(10000);
 expect(banner()).toBeNull();expect(marker()).toBeUndefined();await change(true,'pageshow',false);await step(5000);expect(banner()).not.toBeNull();
});
test('背景等待中另一頁已提醒，回前景不得再次顯示',async()=>{
 await open();await play(720);await home();await change(false);await step(5000);
 expect(banner()).toBeNull();await otherTabReminded(false);await step(5000);await change(true);await step(5000);expect(banner()).toBeNull();
});
test('前景回首頁正常提醒一次，關閉後當日不再出現',async()=>{
 await open();await play(720);await home();await step(5000);expect(banner()).not.toBeNull();expect(marker()).toBe(localDateKey(new Date()));
 await act(async()=>(document.querySelector('[data-testid="rest-dismiss"]') as HTMLButtonElement).click());await step(10000);expect(banner()).toBeNull();
});

test('pagehide 後遲到的 visible 事件，即使換路由也不能消耗已達門檻的提醒',async()=>{
 await open();await play(720);await change(false,'pagehide',false);await home();
 await change(false);await change(true);await step(10000);
 expect(banner()).toBeNull();expect(marker()).toBeUndefined();
 await change(false,'pageshow');await step(5000);expect(banner()).toBeNull();
 await change(true);await step(5000);expect(banner()).not.toBeNull();expect(marker()).toBe(localDateKey(new Date()));
});

test('pagehide 後遲到的 visible 事件不能把未滿門檻的背景時間算成遊玩',async()=>{
 await open('#/');await play(710);key();await change(false,'pagehide',false);
 await change(true);await step(20000);expect(banner()).toBeNull();expect(marker()).toBeUndefined();
 await change(true,'pageshow');await play(5);expect(banner()).toBeNull();
 await play(5);expect(banner()).not.toBeNull();expect(marker()).toBe(localDateKey(new Date()));
});
