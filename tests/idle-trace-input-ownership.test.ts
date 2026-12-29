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
const host=()=>document.querySelector('.writer-host')!;
const surface=()=>{const h=host(); if(!h.firstElementChild) h.appendChild(document.createElement('span'));return h.firstElementChild!;};
const touch=(type:string,count:number,target:EventTarget=surface())=>{
 const e=new window.Event(type,{bubbles:true,cancelable:true});
 Object.defineProperty(e,'touches',{value:Array.from({length:count},(_,identifier)=>({identifier}))});
 act(()=>target.dispatchEvent(e));return e;
};
const mouse=(type:string,button:number,target:EventTarget=surface())=>{
 const e=new window.MouseEvent(type,{bubbles:true,cancelable:true,button});
 act(()=>target.dispatchEvent(e));return e;
};
for(const button of [1,2])test(`非主鍵 ${button} 不傳進 HanziWriter，主鍵仍可完成`,async()=>{
 const done=await open(true);finish(0);const downstream=vi.fn();
 surface().addEventListener('mousedown',downstream);
 const blocked=mouse('mousedown',button);
 expect(blocked.defaultPrevented).toBe(true);expect(downstream).not.toHaveBeenCalled();
 mouse('mouseup',button,document);
 expect(phase()).toBe('quiz');expect(done).not.toHaveBeenCalled();
 expect(mouse('mousedown',0).defaultPrevented).toBe(false);expect(downstream).toHaveBeenCalledTimes(1);
 mouse('mouseup',0,document);act(()=>quizAt(0).onComplete());expect(done).toHaveBeenCalledWith(0);
});
test('同時兩指開始不傳進 writer，全部放開後可新寫',async()=>{
 const done=await open(true);finish(0);const downstream=vi.fn();surface().addEventListener('touchstart',downstream);
 expect(touch('touchstart',2).defaultPrevented).toBe(true);expect(downstream).not.toHaveBeenCalled();
 touch('touchend',0,document);expect(touch('touchstart',1).defaultPrevented).toBe(false);
 touch('touchend',0,document);act(()=>quizAt(0).onComplete());expect(done).toHaveBeenCalledWith(0);
});
for(const outside of [false,true])test(`在途筆第二指插入（${outside?'板外':'板內'}）取消舊筆且保留已完成筆與錯筆`,async()=>{
 const done=await open(true);finish(0);const old=quizAt(0);
 act(()=>old.onMistake({strokeNum:0}));act(()=>old.onCorrectStroke({strokeNum:0}));
 touch('touchstart',1);touch('touchstart',2,outside?document.body:surface());
 expect(mocks.quiz).toHaveBeenCalledTimes(2);expect(quizAt(1).quizStartStrokeNum).toBe(1);
 touch('touchend',1,document);act(()=>old.onComplete());expect(done).not.toHaveBeenCalled();expect(phase()).toBe('quiz');
 touch('touchend',0,document);expect(touch('touchstart',1).defaultPrevented).toBe(false);
 touch('touchend',0,document);act(()=>quizAt(1).onComplete());expect(done).toHaveBeenCalledWith(1);
});
test('主鍵繪寫中非主鍵放開取消舊筆，之後新的主鍵可完成',async()=>{
 const done=await open(true);finish(0);const old=quizAt(0);
 mouse('mousedown',0);mouse('mouseup',2,document);expect(mocks.quiz).toHaveBeenCalledTimes(2);
 act(()=>old.onComplete());expect(done).not.toHaveBeenCalled();expect(phase()).toBe('quiz');
 mouse('mouseup',0,document);mouse('mousedown',0);mouse('mouseup',0,document);act(()=>quizAt(1).onComplete());expect(done).toHaveBeenCalledWith(0);
});
