import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';
import { CharFlow } from '../src/screens/CharFlow';

const mock = vi.hoisted(() => ({ instances: [] as any[], feedback: vi.fn() }));
vi.mock('hanzi-writer',()=>({default:{
  create: vi.fn(()=>{const w={quiz:vi.fn(),cancelQuiz:vi.fn(),hideCharacter:vi.fn(),animateCharacter:vi.fn(),updateDimensions:vi.fn()};mock.instances.push(w);return w;}),
  getScalingTransform:()=>({transform:''}),
}}));
vi.mock('../src/speech/say',()=>({say:vi.fn(),sayFeedback:mock.feedback,stopSaying:vi.fn()}));
vi.mock('../src/speech/usePromptSpeech',()=>({usePromptSpeech:vi.fn()}));
vi.mock('../src/art/Art',()=>({Art:()=>null,lessonArtId:()=>''}));
vi.mock('../src/fx/celebrate',()=>({celebrate:vi.fn(),centerOf:vi.fn()}));
vi.mock('../src/components/Stars',()=>({StarBurst:()=>null}));
vi.mock('../src/components/GestureGuide',()=>({GestureGuide:()=>null}));
vi.mock('../src/settings/settings',()=>({currentSettings:()=>({strokeSpeed:'mid',zhuyin:true}),STROKE_SPEED:{mid:{speed:1,gap:0}}}));
vi.mock('../src/screens/stroke-leniency',()=>({quizParamsForStroke:(_m:unknown,i:number)=>({leniency:1.2,averageDistanceThreshold:i===1?550:350})}));

const lesson=JSON.parse(readFileSync('public/content/k1-00.json','utf8')) as Lesson;
const data=lesson.chars.find(c=>c.char==='三')!;
let dom:JSDOM|undefined,root:Root|undefined;
const board=()=>document.querySelector('[data-testid="writer-box"]')!;
const host=()=>document.querySelector('.writer-host')!;
const writer=()=>mock.instances[0];
const latest=()=>writer().quiz.mock.calls.at(-1)[0];
function click(selector:string){act(()=>document.querySelector<HTMLElement>(selector)!.click());}
function cancel(){act(()=>host().dispatchEvent(new dom!.window.Event('touchcancel',{bubbles:true,cancelable:true})));}
async function open(){
 mock.instances.length=0;mock.feedback.mockClear();
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
 for(const key of ['window','document','navigator','location','localStorage','HTMLElement','Element','Event','MouseEvent'])vi.stubGlobal(key,key==='window'?dom.window:(dom.window as any)[key]);
 vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
 vi.useFakeTimers();
 const onWritingDone=vi.fn();
 root=createRoot(document.getElementById('root')!);
 await act(async()=>root!.render(React.createElement(CharFlow,{lesson,data,step:'stroke',guidesSeen:{},onGuideSeen:vi.fn(),onStepChange:vi.fn(),onBack:vi.fn(),onBackToMap:vi.fn(),onFinish:vi.fn(),onWritingDone,dictationPending:false,onDictationResult:vi.fn()})));
 click('[data-testid="btn-rewrite"]');
 return {onWritingDone};
}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.useRealTimers();vi.unstubAllGlobals();root=undefined;dom=undefined;});
test('觸控取消後舊 onComplete 不得完成或儲存，新 quiz 仍可完成',async()=>{const c=await open();const old=latest();cancel();expect(writer().quiz.mock.calls).toHaveLength(2);act(()=>old.onComplete());expect(c.onWritingDone).not.toHaveBeenCalled();expect(board().getAttribute('data-phase')).toBe('quiz');act(()=>latest().onComplete());expect(c.onWritingDone).toHaveBeenCalledWith(0);expect(c.onWritingDone).toHaveBeenCalledTimes(1);});
test('被取消的 quiz 舊 onMistake 不得增加錯誤或提示',async()=>{const c=await open();const old=latest();cancel();act(()=>old.onMistake({strokeNum:0}));expect(mock.feedback).not.toHaveBeenCalled();act(()=>latest().onComplete());expect(c.onWritingDone).toHaveBeenCalledWith(0);});
test('被取消的 quiz 舊 onCorrect 不得移動還原筆索引',async()=>{await open();const old=latest();cancel();act(()=>old.onCorrectStroke({strokeNum:1}));cancel();expect(latest().quizStartStrokeNum).toBe(0);});
test('參數切換的舊延遲重啟不可覆蓋取消後的新 quiz',async()=>{await open();const old=latest();act(()=>old.onCorrectStroke({strokeNum:0}));cancel();expect(latest().quizStartStrokeNum).toBe(1);expect(writer().quiz.mock.calls).toHaveLength(2);act(()=>vi.advanceTimersByTime(5));expect(writer().quiz.mock.calls).toHaveLength(2);});
test('正常不同參數切換仍會從下一筆重啟',async()=>{await open();act(()=>latest().onCorrectStroke({strokeNum:0}));act(()=>vi.advanceTimersByTime(5));expect(writer().quiz.mock.calls).toHaveLength(2);expect(latest().quizStartStrokeNum).toBe(1);});
test('重播筆順作廢舊 quiz 的完成 callback',async()=>{const c=await open();const old=latest();click('[data-testid="btn-replay"]');act(()=>old.onComplete());expect(c.onWritingDone).not.toHaveBeenCalled();expect(board().getAttribute('data-phase')).toBe('animating');});
test('離開寫字畫面作廢舊 quiz 完成 callback',async()=>{const c=await open();const old=latest();await act(async()=>root!.unmount());root=undefined;act(()=>old.onComplete());expect(c.onWritingDone).not.toHaveBeenCalled();});
test('筆順示範中遲到取消不打斷示範或開寫字',async()=>{await open();click('[data-testid="btn-replay"]');cancel();expect(writer().quiz.mock.calls).toHaveLength(1);expect(board().getAttribute('data-phase')).toBe('animating');});
test('末筆判定完成後、完成 callback 前的取消不重啟已完成的 quiz',async()=>{const c=await open();const current=latest();act(()=>current.onCorrectStroke({strokeNum:2}));cancel();expect(writer().quiz.mock.calls).toHaveLength(1);act(()=>current.onComplete());expect(c.onWritingDone).toHaveBeenCalledTimes(1);});

function touch(type:string,count:number){
 const event=new dom!.window.Event(type,{bubbles:true,cancelable:true});
 Object.defineProperty(event,'touches',{value:Array.from({length:count},(_,index)=>({identifier:index+1}))});
 act(()=>host().dispatchEvent(event));return event;
}
function mouse(type:string){
 const event=new dom!.window.MouseEvent(type,{bubbles:true,cancelable:true,button:0,clientX:10,clientY:10});
 act(()=>host().dispatchEvent(event));return event;
}
for(const kind of ['blur','pagehide','visibilitychange'] as const){
 for(const input of ['touch','mouse'] as const){
  test(`筆順 ${input} 中途遇 ${kind}：只重啟未完成筆，晚到 callback 不計分`,async()=>{
   const c=await open();let visibility='visible';
   Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>visibility});
   const old=latest();act(()=>old.onCorrectStroke({strokeNum:0}));act(()=>vi.advanceTimersByTime(5));
   const stale=latest();
   if(input==='touch')touch('touchstart',1);else mouse('mousedown');
   if(kind==='visibilitychange')visibility='hidden';
   act(()=> (kind==='visibilitychange'?document:window).dispatchEvent(new Event(kind)));
   visibility='visible';
   if(kind==='pagehide')act(()=>window.dispatchEvent(new Event('pageshow')));
   if(kind==='visibilitychange')act(()=>document.dispatchEvent(new Event('visibilitychange')));
   expect(writer().quiz.mock.calls).toHaveLength(3);
   expect(latest().quizStartStrokeNum).toBe(1);
   act(()=>stale.onMistake({strokeNum:1}));act(()=>stale.onComplete());
   expect(mock.feedback).not.toHaveBeenCalled();expect(c.onWritingDone).not.toHaveBeenCalled();
   if(input==='touch')touch('touchend',0);else mouse('mouseup');
   act(()=>latest().onComplete());expect(c.onWritingDone).toHaveBeenCalledTimes(1);
  });
 }
}
test('未寫字或仍然可見的 visibilitychange 不重開正常 quiz',async()=>{
 await open();act(()=>window.dispatchEvent(new Event('blur')));
 expect(writer().quiz.mock.calls).toHaveLength(1);
 mouse('mousedown');act(()=>document.dispatchEvent(new Event('visibilitychange')));
 expect(writer().quiz.mock.calls).toHaveLength(1);
});
test('hidden 尚未通知，遲到 mouseup 或 touchend 不可使用舊 quiz',async()=>{
 const c=await open();let visibility='visible';Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>visibility});
 mouse('mousedown');const mouseQuiz=latest();visibility='hidden';mouse('mouseup');
 expect(writer().quiz.mock.calls).toHaveLength(2);act(()=>mouseQuiz.onComplete());expect(c.onWritingDone).not.toHaveBeenCalled();
 visibility='visible';touch('touchstart',1);const touchQuiz=latest();visibility='hidden';touch('touchend',0);
 expect(writer().quiz.mock.calls).toHaveLength(3);act(()=>touchQuiz.onComplete());expect(c.onWritingDone).not.toHaveBeenCalled();
});
test('hidden 已成立但未通知時，touchstart 及 mousedown 均拒絕起筆',async()=>{
 await open();Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
 expect(touch('touchstart',1).defaultPrevented).toBe(true);expect(mouse('mousedown').defaultPrevented).toBe(true);
});
test('pagehide 後仍 visible 且未 pageshow 前不接受觸控或滑鼠，恢復後可開始',async()=>{
 await open();act(()=>window.dispatchEvent(new Event('pagehide')));act(()=>document.dispatchEvent(new Event('visibilitychange')));
 expect(touch('touchstart',1).defaultPrevented).toBe(true);expect(mouse('mousedown').defaultPrevented).toBe(true);
 act(()=>window.dispatchEvent(new Event('pageshow')));
 expect(touch('touchstart',1).defaultPrevented).toBe(false);touch('touchend',0);
 expect(mouse('mousedown').defaultPrevented).toBe(false);
});
test('hidden 尚未通知時，遲到 mousemove 或 touchmove 使舊 quiz 作廢',async()=>{
 const c=await open();let visibility='visible';Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>visibility});
 mouse('mousedown');const mouseQuiz=latest();visibility='hidden';mouse('mousemove');visibility='visible';mouse('mouseup');
 expect(writer().quiz.mock.calls).toHaveLength(2);act(()=>mouseQuiz.onComplete());expect(c.onWritingDone).not.toHaveBeenCalled();
 touch('touchstart',1);const touchQuiz=latest();visibility='hidden';touch('touchmove',1);visibility='visible';touch('touchend',0);
 expect(writer().quiz.mock.calls).toHaveLength(3);act(()=>touchQuiz.onComplete());expect(c.onWritingDone).not.toHaveBeenCalled();
});

const demo=()=>mock.instances[1];
const lastDemo=()=>demo().animateCharacter.mock.calls.at(-1)[0];
for(const canceled of [true,false])test(`快速重播筆順：舊示範回呼 canceled=${canceled} 不得提前開始新描寫`,async()=>{
 const c=await open();
 click('[data-testid="btn-replay"]');const previous=lastDemo();
 click('[data-testid="btn-replay"]');const current=lastDemo();
 act(()=>previous.onComplete({canceled}));
 expect(board().getAttribute('data-phase')).toBe('animating');
 expect(writer().quiz.mock.calls).toHaveLength(1);expect(c.onWritingDone).not.toHaveBeenCalled();
 act(()=>current.onComplete({canceled:false}));
 expect(board().getAttribute('data-phase')).toBe('quiz');expect(writer().quiz.mock.calls).toHaveLength(2);
});
test('筆順播放中手動按寫字，遲到示範回呼不得重開描寫',async()=>{
 const c=await open();click('[data-testid="btn-replay"]');const previous=lastDemo();
 click('[data-testid="btn-rewrite"]');expect(board().getAttribute('data-phase')).toBe('quiz');
 expect(writer().quiz.mock.calls).toHaveLength(2);
 act(()=>previous.onComplete({canceled:false}));
 expect(writer().quiz.mock.calls).toHaveLength(2);expect(c.onWritingDone).not.toHaveBeenCalled();
});
