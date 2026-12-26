import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React,{act} from 'react';
import { createRoot,type Root } from 'react-dom/client';
import { Quiz } from '../src/screens/Quiz';
import lessonData from '../public/content/bpmf-01.json';
import type { Lesson } from '../src/data/types';

vi.mock('../src/art/Art',()=>({Art:()=>null,ArtStars:()=>null,ScreenBg:()=>null,lessonArtId:()=>''}));
vi.mock('../src/components/YuanyuanFigure',()=>({YuanyuanFigure:()=>null}));
vi.mock('../src/components/Stars',()=>({StarBurst:()=>null}));
vi.mock('../src/speech/say',()=>({say:vi.fn(),sayFeedback:vi.fn(),sayRestLine:vi.fn(),stopSaying:vi.fn()}));
vi.mock('../src/speech/usePromptSpeech',()=>({usePromptSpeech:()=>()=>{}}));
vi.mock('../src/fx/celebrate',()=>({celebrate:vi.fn(),centerOf:()=>undefined}));
let dom:JSDOM|undefined,root:Root|undefined;
const q=(id:string)=>document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
const lesson=lessonData as unknown as Lesson;
const tile=(c:string)=>document.querySelector<HTMLElement>(`[data-testid="tile"][data-char="${c}"]`)!;
async function open(){
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 for(const k of ['window','document','navigator','HTMLElement','Element','Event','MouseEvent','localStorage'])vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.spyOn(dom.window,'scrollTo').mockImplementation(()=>{});
 vi.useFakeTimers();vi.stubGlobal('requestAnimationFrame',(cb:FrameRequestCallback)=>setTimeout(()=>cb(Date.now()),16));
 root=createRoot(document.getElementById('root')!);
 const onFinish=vi.fn(); await act(async()=>root!.render(React.createElement(Quiz,{lesson,quizIndex:0,onBack:vi.fn(),onFinish})));
 return {onFinish};
}
function tick(ms:number){act(()=>vi.advanceTimersByTime(ms));}
function pointer(target:EventTarget,type:string){
 const ev=new dom!.window.MouseEvent(type,{bubbles:true,clientX:20,clientY:250,button:0});
 Object.defineProperties(ev,{pointerId:{value:1},isPrimary:{value:true},pointerType:{value:'touch'}});
 act(()=>target.dispatchEvent(ev));
}
function choose(c:string){expect(tile(c)).toBeTruthy();pointer(tile(c),'pointerdown');pointer(window,'pointerup')}
async function unmount(){if(root){await act(async()=>root!.unmount()); root=undefined;}}
afterEach(async()=>{await unmount();dom?.window.close();vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals();dom=undefined});
test('未操作時第一題正常示範450ms出現並完整保留1700ms',async()=>{
 await open();tick(449);expect(q('quiz-demo')).toBeNull();tick(1);expect(q('quiz-demo')).not.toBeNull();tick(1699);expect(q('quiz-demo')).not.toBeNull();tick(1);expect(q('quiz-demo')).toBeNull();
});
test('孩子已操作字卡，尚未出現的手指示範應取消',async()=>{
 await open();tick(100);choose('ㄆ');tick(350);console.log('已作答後 demo',!!q('quiz-demo'));expect(q('quiz-demo')).toBeNull();
});
test('第一輪示範中耗盡五心重玩，新示範不被舊輪計時提前清除',async()=>{
 const c=await open();tick(450);expect(q('quiz-demo')).not.toBeNull();for(let i=0;i<5;i++)choose('ㄆ');
 expect(q('quiz-exhausted')).not.toBeNull();expect(c.onFinish).toHaveBeenCalledTimes(1);
 const retry=[...document.querySelectorAll('button')].find(b=>b.textContent?.trim()==='再挑戰一次')!;act(()=>retry.click());
 tick(450);expect(q('quiz-demo')).not.toBeNull();tick(1250);
 console.log('新示範經過1250ms、舊輪到期後 demo',!!q('quiz-demo'));expect(q('quiz-demo')).not.toBeNull();tick(449);expect(q('quiz-demo')).not.toBeNull();tick(1);expect(q('quiz-demo')).toBeNull();
});
test('示範顯示中離開測驗，清除示範計時器',async()=>{
 await open();tick(450);expect(q('quiz-demo')).not.toBeNull();await unmount();console.log('離開後未清 timer',vi.getTimerCount());expect(vi.getTimerCount()).toBe(0);
});
