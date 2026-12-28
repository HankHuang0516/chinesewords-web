import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';
const mocks=vi.hoisted(()=>({
  callbacks:[] as Array<(result:{canceled:boolean})=>void>,
  quiz:vi.fn(),cancelQuiz:vi.fn(),hideCharacter:vi.fn(),
  animateCharacter:vi.fn(),updateDimensions:vi.fn(),
}));
vi.mock('hanzi-writer',()=>({default:{create:()=>({
  quiz:mocks.quiz,cancelQuiz:mocks.cancelQuiz,hideCharacter:mocks.hideCharacter,
  animateCharacter:mocks.animateCharacter,updateDimensions:mocks.updateDimensions,
}),getScalingTransform:()=>({transform:''})}}));
vi.mock('../src/speech/say',()=>({say:vi.fn(),sayFeedback:vi.fn(),stopSaying:vi.fn()}));
vi.mock('../src/speech/usePromptSpeech',()=>({usePromptSpeech:()=>()=>{}}));
vi.mock('../src/art/Art',()=>({Art:()=>null,lessonArtId:(_:string,id:string)=>id}));
vi.mock('../src/fx/celebrate',()=>({celebrate:vi.fn(),centerOf:()=>({x:0,y:0})}));
import { CharFlow } from '../src/screens/CharFlow';

let dom:JSDOM|undefined, root:Root|undefined;
const lesson=JSON.parse(readFileSync('public/content/bpmf-01.json','utf8')) as Lesson;
const phase=()=>document.querySelector('[data-testid=writer-box]')?.getAttribute('data-phase');
const finish=(i:number,canceled=false)=>act(()=>mocks.callbacks[i]({canceled}));
async function open(trace=false){
 dom=new JSDOM('<div id="root"></div>',{url:trace?'https://example.test/?mode=trace':'https://example.test/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
 for(const k of ['window','document','navigator','location','localStorage','HTMLElement','Element','Event','MouseEvent','requestAnimationFrame','cancelAnimationFrame'])vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});
 vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,text:async()=>''})));
 vi.useFakeTimers();vi.clearAllMocks();mocks.callbacks.length=0;
 mocks.animateCharacter.mockImplementation(({onComplete})=>{mocks.callbacks.push(onComplete)});
 const onWritingDone=vi.fn();
 root=createRoot(document.getElementById('root')!);
 await act(async()=>root!.render(React.createElement(CharFlow,{lesson,data:lesson.chars[1],step:'stroke',onStepChange:vi.fn(),onBack:vi.fn(),onFinish:vi.fn(),onWritingDone})));
 act(()=>vi.advanceTimersByTime(250));expect(mocks.callbacks).toHaveLength(1);
 return onWritingDone;
}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.useRealTimers();vi.unstubAllGlobals();dom=undefined;root=undefined;});

type QuizCallbacks={quizStartStrokeNum?:number,onCorrectStroke:(d:{strokeNum:number})=>void,onMistake:(d:{strokeNum:number})=>void,onComplete:()=>void};
const quizAt=(i:number)=>mocks.quiz.mock.calls[i][0] as QuizCallbacks;
const touch=(type:string)=>act(()=>{
 const target=type==='touchstart'?document.querySelector('.writer-host')!:document;
 target.dispatchEvent(new window.Event(type,{bubbles:true,cancelable:true}));
});

const mouse=(type:string,target:EventTarget=document)=>act(()=>target.dispatchEvent(new window.MouseEvent(type,{bubbles:true,cancelable:true,button:0})));
const lifecycle=(type:string)=>act(()=>window.dispatchEvent(new window.Event(type)));
const visibility=(hidden:boolean)=>act(()=>{
 Object.defineProperty(document,'visibilityState',{configurable:true,value:hidden?'hidden':'visible'});
 document.dispatchEvent(new window.Event('visibilitychange'));
});
const host=()=>document.querySelector('.writer-host')!;
test('描寫觸控 pagehide 丟棄舊筆，pageshow 後新筆可完成',async()=>{
 const done=await open(true);finish(0);const old=quizAt(0);
 touch('touchstart');lifecycle('pagehide');expect(mocks.quiz).toHaveBeenCalledTimes(2);
 touch('touchend');act(()=>old.onComplete());expect(done).not.toHaveBeenCalled();expect(phase()).toBe('quiz');
 lifecycle('pageshow');touch('touchstart');touch('touchend');act(()=>quizAt(1).onComplete());expect(done).toHaveBeenCalledWith(0);
});
test('滑鼠描寫 blur 丟棄在途筆，保留已正確筆及真實錯筆',async()=>{
 const done=await open(true);finish(0);const old=quizAt(0);
 act(()=>old.onMistake({strokeNum:0}));act(()=>old.onCorrectStroke({strokeNum:0}));
 mouse('mousedown',host());lifecycle('blur');expect(quizAt(1).quizStartStrokeNum).toBe(1);
 mouse('mouseup');act(()=>old.onComplete());expect(done).not.toHaveBeenCalled();
 mouse('mousedown',host());mouse('mouseup');act(()=>quizAt(1).onComplete());expect(done).toHaveBeenCalledWith(1);
});
test('背景 visibilitychange 中斷觸控且不讓隱藏時開始',async()=>{
 const done=await open(true);finish(0);const old=quizAt(0);
 touch('touchstart');visibility(true);expect(mocks.quiz).toHaveBeenCalledTimes(2);
 touch('touchend');act(()=>old.onComplete());expect(done).not.toHaveBeenCalled();
 const e=new window.Event('touchstart',{bubbles:true,cancelable:true});act(()=>host().dispatchEvent(e));expect(e.defaultPrevented).toBe(true);
 const m=new window.MouseEvent('mousedown',{bubbles:true,cancelable:true,button:0});act(()=>host().dispatchEvent(m));expect(m.defaultPrevented).toBe(true);
 visibility(false);touch('touchstart');touch('touchend');act(()=>quizAt(1).onComplete());expect(done).toHaveBeenCalledTimes(1);
});
test('pagehide 後尚未 pageshow，即使 visibility 顯示 visible 仍拒絕新筆',async()=>{
 await open(true);finish(0);lifecycle('pagehide');
 const e=new window.Event('touchstart',{bubbles:true,cancelable:true});act(()=>host().dispatchEvent(e));expect(e.defaultPrevented).toBe(true);
 const m=new window.MouseEvent('mousedown',{bubbles:true,cancelable:true,button:0});act(()=>host().dispatchEvent(m));expect(m.defaultPrevented).toBe(true);
 lifecycle('pageshow');const fresh=new window.Event('touchstart',{bubbles:true,cancelable:true});act(()=>host().dispatchEvent(fresh));expect(fresh.defaultPrevented).toBe(false);
});
test('正常觸控與滑鼠放開後，非繪寫中的切頁不重啟 quiz',async()=>{
 await open(true);finish(0);touch('touchstart');touch('touchend');lifecycle('blur');
 mouse('mousedown',host());mouse('mouseup');lifecycle('pagehide');lifecycle('pageshow');visibility(true);visibility(false);
 expect(mocks.quiz).toHaveBeenCalledTimes(1);
});
for(const input of ['touch','mouse'] as const)for(const event of ['move','end'] as const)test(`未收到 visibilitychange：${input} ${event} 發現已隱藏即取消當前筆`,async()=>{
 const done=await open(true);finish(0);const old=quizAt(0);
 if(input==='touch')touch('touchstart');else mouse('mousedown',host());
 Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
 if(input==='touch')touch('touch'+event);else mouse(event==='move'?'mousemove':'mouseup');
 expect(mocks.quiz).toHaveBeenCalledTimes(2);act(()=>old.onComplete());expect(done).not.toHaveBeenCalled();
});
