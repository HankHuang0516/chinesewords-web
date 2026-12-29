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
let sideways=false;const listeners=new Set<()=>void>();
const rotate=(value:boolean)=>act(()=>{sideways=value;listeners.forEach(f=>f());});
const lesson=JSON.parse(readFileSync('public/content/bpmf-01.json','utf8')) as Lesson;
const phase=()=>document.querySelector('[data-testid=writer-box]')?.getAttribute('data-phase');
const finish=(i:number,canceled=false)=>act(()=>mocks.callbacks[i]({canceled}));
async function open(trace=false){
 dom=new JSDOM('<div id="root"></div>',{url:trace?'https://example.test/?mode=trace':'https://example.test/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
 for(const k of ['window','document','navigator','location','localStorage','HTMLElement','Element','Event','MouseEvent','requestAnimationFrame','cancelAnimationFrame'])vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});
 vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,text:async()=>''})));
 vi.useFakeTimers();vi.clearAllMocks();mocks.callbacks.length=0;
 sideways=false;listeners.clear();dom.window.matchMedia=(q:string)=>({get matches(){return sideways&&q.includes('landscape');},addEventListener:(_e:string,f:()=>void)=>listeners.add(f),removeEventListener:(_e:string,f:()=>void)=>listeners.delete(f)}) as unknown as MediaQueryList;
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
const host=()=>document.querySelector('.writer-host')!;

for(const input of ['touch','mouse'] as const)test(`描寫 ${input} 橫放轉直要丟棄舊筆、保留已完成筆並允許新筆`,async()=>{
 const done=await open(true);finish(0);const old=quizAt(0);
 act(()=>old.onMistake({strokeNum:0}));act(()=>old.onCorrectStroke({strokeNum:0}));
 if(input==='touch')touch('touchstart');else mouse('mousedown',host());
 rotate(true);rotate(false);expect(mocks.quiz).toHaveBeenCalledTimes(2);expect(quizAt(1).quizStartStrokeNum).toBe(1);
 if(input==='touch')touch('touchend');else mouse('mouseup');act(()=>old.onComplete());expect(done).not.toHaveBeenCalled();expect(phase()).toBe('quiz');
 if(input==='touch'){touch('touchstart');touch('touchend');}else{mouse('mousedown',host());mouse('mouseup');}
 act(()=>quizAt(1).onComplete());expect(done).toHaveBeenCalledWith(1);expect(done).toHaveBeenCalledTimes(1);
});
for(const input of ['touch','mouse'] as const)test(`媒體已橫放但事件延遲，${input} 放開不可判舊筆`,async()=>{
 const done=await open(true);finish(0);const old=quizAt(0);
 if(input==='touch')touch('touchstart');else mouse('mousedown',host());
 sideways=true;if(input==='touch')touch('touchend');else mouse('mouseup');
 expect(mocks.quiz).toHaveBeenCalledTimes(2);act(()=>old.onComplete());expect(done).not.toHaveBeenCalled();
});
test('提示視窗仍開著時不可開始新筆，也不可判舊筆',async()=>{
 const done=await open(true);finish(0);const old=quizAt(0);
 touch('touchstart');const d=document.createElement('dialog');d.className='orientation-notice';d.open=true;document.body.append(d);
 touch('touchend');expect(mocks.quiz).toHaveBeenCalledTimes(2);act(()=>old.onComplete());expect(done).not.toHaveBeenCalled();
 const e=new window.Event('touchstart',{bubbles:true,cancelable:true});act(()=>host().dispatchEvent(e));expect(e.defaultPrevented).toBe(true);
 d.open=false;const fresh=new window.Event('touchstart',{bubbles:true,cancelable:true});act(()=>host().dispatchEvent(fresh));expect(fresh.defaultPrevented).toBe(false);
 touch('touchend');act(()=>quizAt(1).onComplete());expect(done).toHaveBeenCalledWith(0);
});
test('直放一般描寫正常完成，不重啟筆順',async()=>{
 const done=await open(true);finish(0);const e=new window.Event('touchstart',{bubbles:true,cancelable:true});act(()=>host().dispatchEvent(e));expect(e.defaultPrevented).toBe(false);touch('touchend');expect(mocks.quiz).toHaveBeenCalledTimes(1);act(()=>quizAt(0).onComplete());expect(done).toHaveBeenCalledWith(0);
});
