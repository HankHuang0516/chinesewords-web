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
test('描寫模式取消當前筆，晚到舊完成不得計分，重新寫正常完成',async()=>{
 const done=await open(true);finish(0);const old=quizAt(0);
 touch('touchstart');touch('touchcancel');
 expect(mocks.quiz).toHaveBeenCalledTimes(2);expect(mocks.cancelQuiz).toHaveBeenCalled();
 expect(quizAt(1).quizStartStrokeNum).toBe(0);
 act(()=>old.onComplete());expect(done).not.toHaveBeenCalled();expect(phase()).toBe('quiz');
 act(()=>quizAt(1).onComplete());expect(done).toHaveBeenCalledTimes(1);expect(done).toHaveBeenCalledWith(0);
});
test('取消保留上一筆與既有錯誤，舊錯誤、正確回呼不改變新筆',async()=>{
 const done=await open(true);finish(0);const old=quizAt(0);
 act(()=>old.onMistake({strokeNum:0}));act(()=>old.onCorrectStroke({strokeNum:0}));
 touch('touchstart');touch('touchcancel');
 expect(mocks.quiz).toHaveBeenCalledTimes(2);expect(quizAt(1).quizStartStrokeNum).toBe(1);
 act(()=>old.onMistake({strokeNum:1}));act(()=>old.onCorrectStroke({strokeNum:1}));
 touch('touchstart');touch('touchcancel');expect(quizAt(2).quizStartStrokeNum).toBe(1);
 act(()=>quizAt(2).onComplete());expect(done).toHaveBeenCalledWith(1);
});
test('正常放開與無關 cancel 不重啟描寫',async()=>{
 await open(true);finish(0);touch('touchcancel');touch('touchstart');touch('touchend');touch('touchcancel');
 expect(mocks.quiz).toHaveBeenCalledTimes(1);
});
test('黏土模式取消觸控不啟動描寫 quiz',async()=>{
 await open();finish(0);touch('touchstart');touch('touchcancel');expect(mocks.quiz).not.toHaveBeenCalled();
});
