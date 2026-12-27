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
const banner=()=>document.querySelector('[data-testid="rest-banner"]');
const step=async(ms:number)=>act(async()=>{vi.advanceTimersByTime(ms);});
const key=()=>act(()=>window.dispatchEvent(new dom!.window.KeyboardEvent('keydown',{key:'a'})));
async function open(hash='#/settings'){
 vi.useFakeTimers({toFake:["Date","performance","setTimeout","clearTimeout","setInterval","clearInterval"]});vi.setSystemTime(new Date('2026-12-27T10:00:00'));
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/'+hash,virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
 for(const k of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent','StorageEvent','scrollY'])vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('requestAnimationFrame',(fn:FrameRequestCallback)=>setTimeout(()=>fn(16),16));
 vi.stubGlobal('cancelAnimationFrame',(id:number)=>clearTimeout(id));dom.window.scrollTo=()=>{};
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
test('已在設定頁累積12分鐘，另一頁已提醒後回首頁不可重複',async()=>{
 await open();await play(720);expect(banner()).toBeNull();await otherTabReminded();await home();await step(5000);expect(banner()).toBeNull();
});
test('另一頁已寫入已提醒日期但storage事件晚到，回首頁前以最新存檔核對',async()=>{
 await open();await play(720);expect(banner()).toBeNull();await otherTabReminded(false);await home();await step(5000);expect(banner()).toBeNull();
});
test('其他頁未提醒過，設定頁累積12分鐘後回首頁照常提醒一次',async()=>{
 await open();await play(720);expect(banner()).toBeNull();await home();await step(5000);expect(banner()).not.toBeNull();
 await act(async()=>(document.querySelector('[data-testid="rest-dismiss"]') as HTMLButtonElement).click());await step(10000);expect(banner()).toBeNull();
});
test('另一頁只有昨天提醒紀錄，今天仍應正常提醒',async()=>{
 await open();await play(720);await otherTabReminded(true,'2026-12-26');await home();await step(5000);expect(banner()).not.toBeNull();
});
