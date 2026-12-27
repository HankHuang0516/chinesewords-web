import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../src/App';
vi.mock('../src/data/load',()=>({loadIndex:async()=>({grades:[],versions:[]}),loadLesson:async()=>{throw Error('not needed');}}));
vi.mock('../src/art/Art',()=>({Art:()=>null,ArtStars:()=>null,ScreenBg:()=>null}));
vi.mock('../src/screens/Home',()=>({Home:()=>React.createElement('main',null,'首頁')}));
vi.mock('../src/components/YuanyuanFigure',()=>({YuanyuanFigure:()=>null}));
vi.mock('../src/progress/foreground-time',()=>({trackForegroundTime:()=>()=>{}}));
vi.mock('../src/speech/say',()=>({stopSaying:vi.fn(),unlockSpeech:vi.fn(),sayCompanionLine:vi.fn(),say:vi.fn(),sayFeedback:vi.fn(),sayRestLine:vi.fn()}));
let dom:JSDOM|undefined,root:Root|undefined;
let visible=true;
const banner=()=>document.querySelector('[data-testid="rest-banner"]');
const step=async(ms:number)=>act(async()=>{vi.advanceTimersByTime(ms);});
const key=()=>act(()=>window.dispatchEvent(new dom!.window.KeyboardEvent('keydown',{key:'a'})));
const state=async(v:boolean,event='visibilitychange')=>act(async()=>{visible=v;(event==='visibilitychange'?document:window).dispatchEvent(new dom!.window.Event(event));});
const jump=async(ms:number)=>act(async()=>{vi.setSystemTime(Date.now()+ms);});
async function open(){
 vi.useFakeTimers({toFake:["Date","performance","setTimeout","clearTimeout","setInterval","clearInterval"]});vi.setSystemTime(new Date('2026-12-27T10:00:00'));
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/#/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
 for(const k of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent'])vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
 vi.stubGlobal('requestAnimationFrame',(fn:FrameRequestCallback)=>setTimeout(()=>fn(16),16));
 vi.stubGlobal('cancelAnimationFrame',(id:number)=>clearTimeout(id));
 dom.window.scrollTo=()=>{};
 visible=true;Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>visible?'visible':'hidden'});
 root=createRoot(document.getElementById('root')!);await act(async()=>root!.render(React.createElement(App)));
 // Establish a clock, then count real foreground interaction below its cutoff.
 await step(5000);key();
}
async function play(seconds:number){
 while(seconds>0){key();const n=Math.min(50,seconds);await step(n*1000);seconds-=n;}
}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();root=undefined;dom=undefined;vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals();});
test('前景有效遊玩滿12分鐘正常出現，關閉後同日不重覆',async()=>{
 await open();await play(700);expect(banner()).toBeNull();await play(20);expect(banner()).not.toBeNull();
 await act(async()=> (document.querySelector('[data-testid="rest-dismiss"]') as HTMLButtonElement).click());await play(60);expect(banner()).toBeNull();
});
test('背景暫停定時器45秒，恢復前景不可提前休息提醒',async()=>{
 await open();await play(700);key();expect(banner()).toBeNull();
 await state(false);await jump(45000);await state(true);await step(5000);expect(banner()).toBeNull();
 await play(15);expect(banner()).not.toBeNull();
});
test('短背景跨越12分鐘門檻附近的tick，不可算入遊玩',async()=>{
 await open();await play(715);key();await state(false);await step(4000);await state(true);await step(1000);expect(banner()).toBeNull();
 await play(5);expect(banner()).not.toBeNull();
});
test('pagehide/pageshow休眠45秒不計遊玩',async()=>{
 await open();await play(700);key();await state(false,'pagehide');await jump(45000);await state(true,'pageshow');await step(5000);expect(banner()).toBeNull();
 await play(15);expect(banner()).not.toBeNull();
});
test('切換前未滿一次tick的有效前景時間仍應結算',async()=>{
 await open();await play(715);key();await step(3000);await state(false);
 await step(4000);await state(true);expect(banner()).toBeNull();
 // 715 + 3 sec before hiding + 3 sec after resuming = 721 sec.
 await step(3000);expect(banner()).not.toBeNull();
});

test('前景系統時間往前校正60秒，不得當成實際遊玩',async()=>{
 await open();await play(710);key();expect(banner()).toBeNull();
 await jump(60000);await step(5000);expect(banner()).toBeNull();
 await play(5);expect(banner()).not.toBeNull();
});
test('前景系統時間往後校正一小時，閒置仍需在60秒截止',async()=>{
 await open();await play(650);key();await jump(-3600000);
 await step(90000);expect(banner()).toBeNull();
 await play(10);expect(banner()).not.toBeNull();
});
