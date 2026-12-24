import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useHashNavigation } from '../src/navigation/useHashNavigation';

vi.mock('../src/speech/say',()=>({stopSaying:vi.fn()}));
let dom:JSDOM|undefined,root:Root|undefined;
let nav:ReturnType<typeof useHashNavigation<string>>;
let scroll=0,maxScroll=1500;
let scrollTo:ReturnType<typeof vi.fn>;
const tick=(ms:number)=>act(()=>vi.advanceTimersByTime(ms));
function Harness(){nav=useHashNavigation(()=>location.hash,(hash:string)=>hash,()=>true);return React.createElement('main',null,nav.route);}
async function open(){
  dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/#/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
  for(const key of ['window','document','navigator','history','location','Event','KeyboardEvent','PopStateEvent'])vi.stubGlobal(key,key==='window'?dom.window:(dom.window as any)[key]);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.useFakeTimers();
  vi.stubGlobal('requestAnimationFrame',(fn:FrameRequestCallback)=>setTimeout(()=>fn(16),16));
  vi.stubGlobal('cancelAnimationFrame',(id:number)=>clearTimeout(id));
  scroll=0;maxScroll=1500;Object.defineProperty(dom.window,'scrollY',{configurable:true,get:()=>scroll});
  vi.stubGlobal('scrollY',0);Object.defineProperty(globalThis,'scrollY',{configurable:true,get:()=>scroll});
  scrollTo=vi.fn((_x:number,y:number)=>{scroll=Math.min(maxScroll,Math.max(0,y));});dom.window.scrollTo=scrollTo;
  root=createRoot(document.getElementById('root')!);await act(async()=>root!.render(React.createElement(Harness)));
}
function go(hash:string){act(()=>nav.go(hash));expect(document.querySelector('main')!.textContent).toBe(hash);}
function back(hash:string,state:unknown){act(()=>{history.replaceState(state,'',hash);window.dispatchEvent(new PopStateEvent('popstate',{state}));});expect(document.querySelector('main')!.textContent).toBe(hash);}
async function returning(short=false){await open();scroll=700;const home=history.state;go('#/lesson/bpmf-06');const map=history.state;tick(600);maxScroll=short?100:1500;back('#/',home);expect(scroll).toBe(short?100:700);return {home,map};}
function intent(type:string,key?:string){
  act(()=>document.querySelector('main')!.dispatchEvent(type==='keydown'?new KeyboardEvent(type,{key,bubbles:true}):new Event(type,{bubbles:true,cancelable:true})));
}
function userScroll(y:number){scroll=y;act(()=>window.dispatchEvent(new Event('scroll')));}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());root=undefined;dom?.window.close();dom=undefined;vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals();});
for(const [type,key] of [['wheel',undefined],['touchstart',undefined],['pointerdown',undefined],['keydown','PageUp']] as const){
  test(`${type}${key?':'+key:''} 使用者接手捲動後不再跳回`,async()=>{
    await returning();intent(type,key);scrollTo.mockClear();userScroll(300);tick(700);expect(scroll).toBe(300);expect(scrollTo).not.toHaveBeenCalled();
  });
}
test('未介入時，短頁長高後仍恢復原捲動位置',async()=>{
  await returning(true);tick(100);expect(scroll).toBe(100);maxScroll=1500;tick(400);expect(scroll).toBe(700);
});
test('非捲動按鍵不取消仍在等待的恢復',async()=>{
  await returning(true);intent('keydown','a');maxScroll=1500;tick(500);expect(scroll).toBe(700);
});
test('舊還原清除後下一次返回仍可恢復新位置',async()=>{
  const {home}=await returning();intent('wheel');userScroll(320);tick(600);go('#/lesson/bpmf-02');tick(600);back('#/',home);tick(600);expect(scroll).toBe(320);
});
test('卸載後移除還原工作，不再改動捲動',async()=>{
  await returning();await act(async()=>root!.unmount());root=undefined;scrollTo.mockClear();tick(600);expect(scrollTo).not.toHaveBeenCalled();
});
test('下一頁導航已提交但尚未渲染，也不執行舊頁的排程',async()=>{
  await returning();scrollTo.mockClear();let beforeRender=0;
  act(()=>{nav.go('#/settings');vi.advanceTimersByTime(50);beforeRender=scrollTo.mock.calls.length;});
  expect(beforeRender).toBe(0);tick(600);expect(scroll).toBe(0);
});

test('接手捲動後瀏覽器前進再返回，也保留新捲動位置',async()=>{
  const {home,map}=await returning();intent('wheel');userScroll(320);
  back('#/lesson/bpmf-06',map);tick(600);back('#/',home);tick(600);expect(scroll).toBe(320);
});
