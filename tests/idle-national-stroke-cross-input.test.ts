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
const surface=()=>{const h=host();if(!h.firstElementChild)h.appendChild(document.createElement('span'));return h.firstElementChild!;};
function pTouch(type:string,count:number,target:EventTarget=surface()){
 const event=new dom!.window.Event(type,{bubbles:true,cancelable:true});
 Object.defineProperty(event,'touches',{value:Array.from({length:count},(_,index)=>({identifier:index+1}))});
 act(()=>target.dispatchEvent(event));return event;
}
function pMouse(type:string,target:EventTarget=surface()){
 const event=new dom!.window.MouseEvent(type,{bubbles:true,cancelable:true,button:0,clientX:10,clientY:10});
 act(()=>target.dispatchEvent(event));return event;
}
const down=(kind:'touch'|'mouse',target?:EventTarget)=>kind==='touch'?pTouch('touchstart',1,target):pMouse('mousedown',target);
const up=(kind:'touch'|'mouse',target:EventTarget=document)=>kind==='touch'?pTouch('touchend',0,target):pMouse('mouseup',target);
const move=(kind:'touch'|'mouse',target?:EventTarget)=>kind==='touch'?pTouch('touchmove',1,target):pMouse('mousemove',target);
const otherKind=(kind:'touch'|'mouse')=>kind==='touch'?'mouse':'touch';
async function begin(kind:'touch'|'mouse'){
 const c=await open();
 act(()=>latest().onMistake({strokeNum:0}));act(()=>latest().onCorrectStroke({strokeNum:0}));act(()=>vi.advanceTimersByTime(5));
 const old=latest();const count=writer().quiz.mock.calls.length;down(kind);
 return {...c,old,count};
}
function assertInterrupted(c:Awaited<ReturnType<typeof begin>>){
 expect(writer().quiz.mock.calls).toHaveLength(c.count+1);
 expect(latest().quizStartStrokeNum).toBe(1);
 act(()=>c.old.onComplete());expect(c.onWritingDone).not.toHaveBeenCalled();expect(board().getAttribute('data-phase')).toBe('quiz');
}
for(const kind of ['touch','mouse'] as const){
 for(const where of ['inside','outside'] as const)test(`國小筆順 ${kind} 在${where}遇異類起筆，取消未完成筆並保留已完成筆`,async()=>{
  const c=await begin(kind);const f=otherKind(kind);const sink=vi.fn();
  const target=where==='inside'?surface():document.body;
  target.addEventListener(f==='touch'?'touchstart':'mousedown',sink);
  const event=down(f,target);assertInterrupted(c);
  expect(event.defaultPrevented).toBe(where==='inside');
  expect(sink).toHaveBeenCalledTimes(where==='inside'?0:1);
  up(f);up(kind);down(kind);up(kind);
  act(()=>latest().onComplete());expect(c.onWritingDone).toHaveBeenCalledWith(1);
 });
 test(`國小筆順 ${kind} 進行中異類無起點放開不得判題`,async()=>{
  const c=await begin(kind);up(otherKind(kind));assertInterrupted(c);
  up(kind);down(kind);up(kind);act(()=>latest().onComplete());expect(c.onWritingDone).toHaveBeenCalledWith(1);
 });
}
test('國小筆順touch進行中不傳異類mousemove給writer，原touchmove仍正常',async()=>{
 const c=await begin('touch');const foreign=vi.fn(),normal=vi.fn();
 surface().addEventListener('mousemove',foreign);surface().addEventListener('touchmove',normal);
 move('mouse');expect(foreign).not.toHaveBeenCalled();move('touch');expect(normal).toHaveBeenCalledTimes(1);
 expect(writer().quiz.mock.calls).toHaveLength(c.count);
 up('touch');act(()=>latest().onComplete());expect(c.onWritingDone).toHaveBeenCalledWith(1);
});
