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
async function open(hash='#/settings',time='2026-12-27T10:00:00'){
 vi.useFakeTimers({toFake:["Date","performance","setTimeout","clearTimeout","setInterval","clearInterval"]});vi.setSystemTime(new Date(time));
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

const dismiss=async()=>act(async()=>(document.querySelector('[data-testid="rest-dismiss"]') as HTMLButtonElement).click());
const tomorrow=async()=>act(async()=>vi.setSystemTime(new Date('2026-12-28T10:00:00')));
test('昨日已提醒，隔天未重新遊玩不可立刻提醒，累滿12分鐘才再提醒',async()=>{
 await open('#/');await play(720);expect(banner()).not.toBeNull();await dismiss();
 await tomorrow();await step(5000);expect(banner()).toBeNull();
 await play(715);expect(banner()).toBeNull();await play(5);expect(banner()).not.toBeNull();
 expect(JSON.parse(localStorage.getItem(PROGRESS_KEY)!).restRemindedOn).toBe('2026-12-28');
});
test('另一頁今日先提醒，舊累計與pending不能使隔天提前提醒',async()=>{
 await open();await play(720);await otherTabReminded(false);await step(5000);await home();await step(5000);expect(banner()).toBeNull();
 await tomorrow();await step(5000);expect(banner()).toBeNull();await play(715);expect(banner()).toBeNull();await play(5);expect(banner()).not.toBeNull();
});
test('本頁已提醒後同日繼續遊玩，隔天不得沿用舊累積',async()=>{
 await open('#/');await play(720);expect(banner()).not.toBeNull();await dismiss();await play(900);expect(banner()).toBeNull();
 await tomorrow();await step(5000);expect(banner()).toBeNull();await play(715);expect(banner()).toBeNull();await play(5);expect(banner()).not.toBeNull();
});
test('尚未提醒的跨午夜有效遊玩仍可累計到門檻，日期為新一天',async()=>{
 await open('#/','2026-12-27T23:55:00');
 await play(715);expect(banner()).toBeNull();await play(5);expect(banner()).not.toBeNull();
 expect(JSON.parse(localStorage.getItem(PROGRESS_KEY)!).restRemindedOn).toBe('2026-12-28');
});
test('隔天沒有重新整理也不阻擋正常提醒，已提醒當天不重複',async()=>{
 await open('#/');await otherTabReminded(false);await play(720);expect(banner()).toBeNull();
 await tomorrow();await step(5000);expect(banner()).toBeNull();await play(720);expect(banner()).not.toBeNull();await dismiss();await play(720);expect(banner()).toBeNull();
});
test('另一頁寫入昨日記號後本頁直接休眠跨日，未收到storage事件也清除舊pending',async()=>{
 await open();await play(720);await otherTabReminded(false);
 await tomorrow();await home();await step(5000);expect(banner()).toBeNull();
 await play(715);expect(banner()).toBeNull();await play(5);expect(banner()).not.toBeNull();
});
