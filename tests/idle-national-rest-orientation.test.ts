import { afterEach,expect,test,vi } from 'vitest';
import { JSDOM,VirtualConsole } from 'jsdom';
import React,{act} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {RestReminder} from '../src/components/RestReminder';
import {OrientationNotice} from '../src/components/OrientationNotice';
vi.mock('../src/components/CompanionStage',()=>({CompanionStage:()=>null}));
vi.mock('../src/art/Art',()=>({Art:()=>null}));
vi.mock('../src/speech/say',()=>({say:vi.fn(),stopSaying:vi.fn()}));
let sideways=false;
const listeners=new Set<()=>void>();
const rotate=async(v:boolean)=>act(async()=>{sideways=v;listeners.forEach(fn=>fn());});
const orientation=()=>document.querySelector<HTMLDialogElement>('dialog.orientation-notice');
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
 sideways=false;listeners.clear();
 dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
 dom.window.HTMLDialogElement.prototype.close=function(){this.open=false;};
 dom.window.matchMedia=(query:string)=>({get matches(){return sideways&&query.includes('landscape');},addEventListener:(_e:string,fn:()=>void)=>listeners.add(fn),removeEventListener:(_e:string,fn:()=>void)=>listeners.delete(fn)}) as unknown as MediaQueryList;
 if(already)localStorage.setItem(marker,date());
 root=createRoot(document.getElementById('root')!);await act(async()=>root!.render(React.createElement(React.Fragment,null,React.createElement(RestReminder),React.createElement(OrientationNotice))));
}
async function play(s:number){while(s>0){interact();const n=Math.min(60,s);await tick(n*1000);s-=n;}}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();root=undefined;dom=undefined;vi.clearAllTimers();vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals();});

test('橫放轉直視窗顯示時到達休息門檻，不得先消耗今日提醒，轉直才顯示',async()=>{
 await open();await play(719);await rotate(true);expect(orientation()?.open).toBe(true);
 await play(1);expect(localStorage.getItem(marker)).toBeNull();expect(notice()).toBeNull();
 await rotate(false);await tick(1000);expect(orientation()).toBeNull();expect(notice()).not.toBeNull();expect(localStorage.getItem(marker)).toBe(date());
});
test('已橫放但媒體事件尚未送達，不得提前消耗提醒',async()=>{
 await open();await play(719);sideways=true;await play(1);expect(orientation()).toBeNull();expect(notice()).toBeNull();expect(localStorage.getItem(marker)).toBeNull();
 await rotate(true);expect(orientation()?.open).toBe(true);await rotate(false);await tick(1000);expect(notice()).not.toBeNull();
});
test('媒體已轉直但原視窗尚未關閉，不得提前消耗提醒',async()=>{
 await open();await play(719);await rotate(true);sideways=false;await play(1);expect(orientation()?.open).toBe(true);expect(notice()).toBeNull();expect(localStorage.getItem(marker)).toBeNull();
 await rotate(false);await tick(1000);expect(notice()).not.toBeNull();
});
test('直放正常達門檻仍顯示、只一次',async()=>{
 await open();await play(719);expect(notice()).toBeNull();await play(1);expect(notice()).not.toBeNull();expect(localStorage.getItem(marker)).toBe(date());
 await act(async()=>document.querySelector<HTMLButtonElement>('[data-testid="rest-close"]')!.click());await play(720);expect(notice()).toBeNull();
});
