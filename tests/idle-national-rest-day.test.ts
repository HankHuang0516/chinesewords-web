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
test('同日另一分頁先顯示休息提醒，本頁不可再顯示',async()=>{
 await open();await play(700);expect(notice()).toBeNull();await otherTab();await play(30);expect(notice()).toBeNull();
});
test('storage事件尚未送達，也必須在顯示前確認最新同日記號',async()=>{
 await open();await play(700);await otherTab(false);await play(30);expect(notice()).toBeNull();
});
test('前一天提醒過且開著未重整，隔天玩滿12分鐘仍應提醒',async()=>{
 await open('2026-12-27T23:40:00',true);await play(720);expect(notice()).toBeNull();await act(async()=>vi.setSystemTime(new Date('2026-12-28T10:00:00')));await play(720);expect(notice()).not.toBeNull();expect(localStorage.getItem(marker)).toBe(date());
});
test('跨午夜遊玩滿12分鐘，記號使用實際顯示日期',async()=>{
 await open('2026-12-27T23:55:00');await play(720);expect(notice()).not.toBeNull();expect(localStorage.getItem(marker)).toBe(date());
});
test('正常前景到門檻顯示、關閉同日不再顯示，隔天仍能重新提醒',async()=>{
 await open();await play(719);expect(notice()).toBeNull();await play(1);expect(notice()).not.toBeNull();
 await act(async()=>(document.querySelector('[data-testid="rest-close"]') as HTMLButtonElement).click());await play(720);expect(notice()).toBeNull();
 await act(async()=>vi.setSystemTime(new Date('2026-12-28T10:00:00')));await play(719);expect(notice()).toBeNull();await play(1);expect(notice()).not.toBeNull();expect(localStorage.getItem(marker)).toBe(date());
});
test('本機儲存被拒時，同頁仍一天只提醒一次',async()=>{
 await open();vi.spyOn(dom!.window.Storage.prototype,'setItem').mockImplementation(()=>{throw Error('denied');});
 await play(720);expect(notice()).not.toBeNull();await act(async()=>(document.querySelector('[data-testid="rest-close"]') as HTMLButtonElement).click());await play(720);expect(notice()).toBeNull();
});
test('另一頁已提醒的舊累計不可讓隔天提前提醒',async()=>{
 await open();await play(700);await otherTab();await play(1);
 await act(async()=>vi.setSystemTime(new Date('2026-12-28T10:00:00')));
 await play(719);expect(notice()).toBeNull();await play(1);expect(notice()).not.toBeNull();
});
