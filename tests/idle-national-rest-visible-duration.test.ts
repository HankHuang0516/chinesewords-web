import { afterEach,expect,test,vi } from 'vitest';
import { JSDOM,VirtualConsole } from 'jsdom';
import React,{act} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {RestReminder} from '../src/components/RestReminder';
vi.mock('../src/components/CompanionStage',()=>({CompanionStage:()=>null}));
let dom:JSDOM|undefined,root:Root|undefined;
let visible=true;
const change=async(v:boolean,event="visibilitychange",updateDOM=true)=>act(async()=>{if(updateDOM)visible=v;(event==="visibilitychange"?document:window).dispatchEvent(new dom!.window.Event(event));});
const marker='chinesewords-rest-shown';
const notice=()=>document.querySelector('[data-testid="rest-reminder"]');
const tick=async(ms:number)=>act(async()=>vi.advanceTimersByTime(ms));
const interact=()=>act(()=>window.dispatchEvent(new dom!.window.KeyboardEvent('keydown',{key:'a'})));
const date=()=>new Date().toDateString();
// 固定時鐘（看板卡1584）：setSystemTime 寫死 2026-12-27，驗同日／跨日休息提醒，
// 結果只跟相對時刻有關，不隨實際執行日期改變。
async function open(time='2026-12-27T10:00:00',already=false){
 vi.useFakeTimers({toFake:["Date","performance","setTimeout","clearTimeout","setInterval","clearInterval"]});vi.setSystemTime(new Date(time));
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/#/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
 for(const k of ['window','document','navigator','localStorage','HTMLElement','Element','Event','MouseEvent','StorageEvent','location'])vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
 visible=true;Object.defineProperty(document,"visibilityState",{configurable:true,get:()=>visible?"visible":"hidden"});
 if(already)localStorage.setItem(marker,date());
 root=createRoot(document.getElementById('root')!);await act(async()=>root!.render(React.createElement(RestReminder)));
}
async function play(s:number){while(s>0){interact();const n=Math.min(60,s);await tick(n*1000);s-=n;}}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();root=undefined;dom=undefined;vi.clearAllTimers();vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals();});


test('719秒後背景900ms、回前景100ms，不可當成完整有效1秒',async()=>{
 await open();await play(719);interact();await change(false);await tick(900);await change(true);await tick(100);expect(notice()).toBeNull();await tick(1000);expect(notice()).not.toBeNull();
});
test('pagehide已到但visibilityState尚visible，不可在休眠背景累計並提示',async()=>{
 await open();await play(719);interact();await change(false,'pagehide',false);await tick(10000);expect(notice()).toBeNull();expect(localStorage.getItem(marker)).toBeNull();
 await change(true,'pageshow',false);interact();await tick(1000);expect(notice()).not.toBeNull();
});
test('未滿整秒的有效前景片段保留，不因切背景而丟失',async()=>{
 await open();await play(719);interact();await tick(600);await change(false);await tick(1000);expect(notice()).toBeNull();await change(true);await tick(400);expect(notice()).not.toBeNull();
});
test('閒置跨過90秒分界，只計到分界，重新互動不補算閒置',async()=>{
 await open();await play(629);interact();await tick(90000);expect(notice()).toBeNull();await tick(20000);expect(notice()).toBeNull();interact();await tick(1000);expect(notice()).not.toBeNull();
});
test('正常前景滿720秒一次提示，日期正確',async()=>{
 await open();await play(719);expect(notice()).toBeNull();await play(1);expect(notice()).not.toBeNull();expect(localStorage.getItem(marker)).toBe(date());
});


test('pagehide 後遲到 visible 不恢復休息時計，pageshow 才算有效前景',async()=>{
 await open();await play(719);interact();await change(false,'pagehide',false);
 await change(true);await tick(10000);expect(notice()).toBeNull();expect(localStorage.getItem(marker)).toBeNull();
 await change(true,'pageshow');interact();await tick(1000);expect(notice()).not.toBeNull();expect(localStorage.getItem(marker)).toBe(date());
});
test('pagehide 後 hidden→visible 事件不消耗今日提醒，hidden pageshow 仍暫停',async()=>{
 await open();await play(719);interact();await change(false,'pagehide',false);
 await change(false);await tick(2000);await change(true);await tick(5000);
 expect(notice()).toBeNull();expect(localStorage.getItem(marker)).toBeNull();
 await change(false,'pageshow');await tick(10000);expect(notice()).toBeNull();
 await change(true);interact();await tick(1000);expect(notice()).not.toBeNull();expect(localStorage.getItem(marker)).toBe(date());
});
