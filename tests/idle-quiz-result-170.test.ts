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
async function open(hasNext=true){
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 for(const k of ['window','document','navigator','HTMLElement','Element','Event','MouseEvent','localStorage'])vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.spyOn(dom.window,'scrollTo').mockImplementation(()=>{});
 vi.useFakeTimers();vi.stubGlobal('requestAnimationFrame',(cb:FrameRequestCallback)=>setTimeout(()=>cb(Date.now()),16));
 root=createRoot(document.getElementById('root')!);
 const onFinish=vi.fn(),onBack=vi.fn(),onNext=vi.fn(); await act(async()=>root!.render(React.createElement(Quiz,{lesson,quizIndex:0,onBack,onFinish,onNext:hasNext?onNext:null})));
 return {onFinish,onBack,onNext};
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

function finish(){
 for(const item of lesson.quizzes[0].items){
   choose(item.answer);tick(400);
   const next=q('btn-next') as HTMLButtonElement;
   expect(next.disabled).toBe(false);act(()=>next.click());
 }
 expect(q('quiz-finished')).not.toBeNull();
}
function exhaust(){
 const wrong=lesson.quizzes[0].items[0].options.find(c=>c!==lesson.quizzes[0].items[0].answer)!;
 for(let i=0;i<5;i++)choose(wrong);
 expect(q('quiz-exhausted')).not.toBeNull();
}
const header=()=>document.querySelector<HTMLButtonElement>('button[aria-label="回地圖"]')!;
const exhaustedRetry=()=>[...document.querySelectorAll('button')].find(b=>b.textContent?.trim()==='再挑戰一次')!;
const exhaustedBack=()=>[...document.querySelectorAll('button')].find(b=>b.textContent?.trim()==='回地圖')!;
test('完成後重玩再晚到下一關只重玩',async()=>{
 const {onNext,onFinish}=await open();finish();
 const a=q('btn-retry')!,b=q('btn-next-level')!;
 act(()=>{a.click();b.click()});console.log('retry then next',onNext.mock.calls.length,!!q('quiz-progress'));
 expect(onNext).not.toHaveBeenCalled();expect(q('quiz-progress')).not.toBeNull();expect(onFinish).toHaveBeenCalledTimes(1);
});
test('完成後先下一關再晚到重玩不清結果',async()=>{
 const {onNext}=await open();finish();const a=q('btn-retry')!,b=q('btn-next-level')!;
 act(()=>{b.click();a.click()});console.log('next then retry',onNext.mock.calls.length,!!q('quiz-finished'));
 expect(onNext).toHaveBeenCalledTimes(1);expect(q('quiz-finished')).not.toBeNull();
});
test('完成後連點下一關只交棒一次',async()=>{
 const {onNext}=await open();finish();const b=q('btn-next-level')!;
 act(()=>{b.click();b.click()});console.log('double next',onNext.mock.calls.length);expect(onNext).toHaveBeenCalledTimes(1);
});
test('完成後底部與標頭回地圖只交棒一次',async()=>{
 const {onBack}=await open(false);finish();const b=q('btn-back-map')!,a=header();act(()=>{b.click();a.click()});
 console.log('double back',onBack.mock.calls.length);expect(onBack).toHaveBeenCalledTimes(1);
});
test('耗盡五心後先再挑戰，晚到回地圖不能離開',async()=>{
 const {onBack,onFinish}=await open();exhaust();const a=exhaustedRetry(),b=exhaustedBack();
 act(()=>{a.click();b.click()});console.log('exhausted retry then back',onBack.mock.calls.length,!!q('quiz-progress'));
 expect(onBack).not.toHaveBeenCalled();expect(q('quiz-progress')).not.toBeNull();expect(onFinish).toHaveBeenCalledTimes(1);
});
test('耗盡五心先回地圖，晚到再挑戰不清結果',async()=>{
 const {onBack}=await open();exhaust();const a=exhaustedRetry(),b=exhaustedBack();act(()=>{b.click();a.click()});
 console.log('exhausted back then retry',onBack.mock.calls.length,!!q('quiz-exhausted'));
 expect(onBack).toHaveBeenCalledTimes(1);expect(q('quiz-exhausted')).not.toBeNull();
});
test('完成後正常重玩兩輪仍計分兩次',async()=>{
 const {onFinish}=await open();finish();act(()=>q('btn-retry')!.click());finish();expect(onFinish).toHaveBeenCalledTimes(2);
 expect(onFinish.mock.calls.map(c=>c[0].stars)).toEqual([3,3]);
});
test('答題中正常標頭回地圖',async()=>{const {onBack}=await open();act(()=>header().click());expect(onBack).toHaveBeenCalledTimes(1)});
