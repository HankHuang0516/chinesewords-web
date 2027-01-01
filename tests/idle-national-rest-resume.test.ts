import { afterEach,expect,test,vi } from 'vitest';
import { JSDOM,VirtualConsole } from 'jsdom';
import React,{act} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {RestReminder} from '../src/components/RestReminder';
vi.mock('../src/components/CompanionStage',()=>({CompanionStage:()=>null}));
let dom:JSDOM|undefined,root:Root|undefined;
const marker='chinesewords-rest-shown';
const notice=()=>document.querySelector('[data-testid="rest-reminder"]');
const tick=async(ms:number)=>act(async()=>vi.advanceTimersByTime(ms));
const interact=()=>act(()=>window.dispatchEvent(new dom!.window.KeyboardEvent('keydown',{key:'a'})));
const date=()=>new Date().toDateString();
// 固定時鐘（看板卡1584）：setSystemTime 寫死 2026-12-27，驗同日／跨日休息提醒，
// 結果只跟相對時刻有關，不隨實際執行日期改變。
async function open(time='2026-12-27T10:00:00',already=false){
 vi.useFakeTimers({toFake:['Date','performance','setTimeout','clearTimeout','setInterval','clearInterval']});vi.setSystemTime(new Date(time));
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/#/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
 for(const k of ['window','document','navigator','localStorage','HTMLElement','Element','Event','MouseEvent','StorageEvent','location'])vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
 if(already)localStorage.setItem(marker,date());
 root=createRoot(document.getElementById('root')!);await act(async()=>root!.render(React.createElement(RestReminder)));
}
async function play(s:number){while(s>0){interact();const n=Math.min(60,s);await tick(n*1000);s-=n;}}
async function otherTab(notify=true){localStorage.setItem(marker,date());if(notify)await act(async()=>window.dispatchEvent(new dom!.window.StorageEvent('storage',{key:marker,newValue:date(),storageArea:localStorage})));}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();root=undefined;dom=undefined;vi.clearAllTimers();vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals();});

test('另一頁昨日先提醒，本頁未再執行計時即跨日，舊累計不得帶入',async()=>{
 await open();await play(700);await otherTab(false);
 await act(async()=>vi.setSystemTime(new Date('2026-12-28T10:00:00')));
 await play(719);expect(notice()).toBeNull();await play(1);expect(notice()).not.toBeNull();expect(localStorage.getItem(marker)).toBe(date());
});
test('另一頁在本頁隱藏時已提醒，跨日恢復不得提前',async()=>{
 await open();await play(700);Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});await act(async()=>document.dispatchEvent(new dom!.window.Event('visibilitychange')));await otherTab();
 await tick(60000);await act(async()=>vi.setSystemTime(new Date('2026-12-28T10:00:00')));
 Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});await act(async()=>document.dispatchEvent(new dom!.window.Event('visibilitychange')));await play(719);expect(notice()).toBeNull();await play(1);expect(notice()).not.toBeNull();
});
test('昨日尚未提醒的跨午夜有效互動保留累計',async()=>{
 await open('2026-12-27T23:55:00');await play(719);expect(notice()).toBeNull();await play(1);expect(notice()).not.toBeNull();expect(localStorage.getItem(marker)).toBe(date());
});
test('只有更早的提醒記號，不得丟棄本輪跨午夜有效時間',async()=>{
 await open('2026-12-27T23:55:00');localStorage.setItem(marker,new Date('2026-12-26T10:00:00').toDateString());await play(719);expect(notice()).toBeNull();await play(1);expect(notice()).not.toBeNull();expect(localStorage.getItem(marker)).toBe(date());
});
