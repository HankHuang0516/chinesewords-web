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
let sideways=false;const listeners=new Set<()=>void>();
const rotate=(value:boolean)=>act(()=>{sideways=value;listeners.forEach(f=>f());});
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
 vi.useFakeTimers();sideways=false;listeners.clear();dom.window.matchMedia=(q:string)=>({get matches(){return sideways&&q.includes('landscape');},addEventListener:(_e:string,f:()=>void)=>listeners.add(f),removeEventListener:(_e:string,f:()=>void)=>listeners.delete(f)}) as unknown as MediaQueryList;
 const onWritingDone=vi.fn();
 root=createRoot(document.getElementById('root')!);
 await act(async()=>root!.render(React.createElement(CharFlow,{lesson,data,step:'stroke',guidesSeen:{},onGuideSeen:vi.fn(),onStepChange:vi.fn(),onBack:vi.fn(),onBackToMap:vi.fn(),onFinish:vi.fn(),onWritingDone,dictationPending:false,onDictationResult:vi.fn()})));
 click('[data-testid="btn-rewrite"]');
 return {onWritingDone};
}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.useRealTimers();vi.unstubAllGlobals();root=undefined;dom=undefined;});

function mouse(type:string,button=0,buttons=1,target:EventTarget=host()){
 const event=new dom!.window.MouseEvent(type,{bubbles:true,cancelable:true,button,buttons});
 act(()=>target.dispatchEvent(event));return event;
}

function touch(type:string,count:number,target:EventTarget=host()){
 const e=new window.Event(type,{bubbles:true,cancelable:true});Object.defineProperty(e,'touches',{value:Array.from({length:count},(_,identifier)=>({identifier}))});act(()=>target.dispatchEvent(e));return e;
}
for(const input of ['touch','mouse'] as const)test(`國小 ${input} 橫放轉直取消舊筆並保留已完成筆`,async()=>{
 const c=await open();act(()=>latest().onMistake({strokeNum:0}));act(()=>latest().onCorrectStroke({strokeNum:0}));act(()=>vi.advanceTimersByTime(5));
 const stale=latest(),count=writer().quiz.mock.calls.length;
 if(input==='touch')touch('touchstart',1);else mouse('mousedown');
 rotate(true);rotate(false);expect(writer().quiz.mock.calls).toHaveLength(count+1);expect(latest().quizStartStrokeNum).toBe(1);
 if(input==='touch')touch('touchend',0,document);else mouse('mouseup',0,0,document);
 act(()=>stale.onComplete());expect(c.onWritingDone).not.toHaveBeenCalled();expect(board().getAttribute('data-phase')).toBe('quiz');
 if(input==='touch'){touch('touchstart',1);touch('touchend',0,document);}else{mouse('mousedown');mouse('mouseup',0,0,document);}
 act(()=>latest().onComplete());expect(c.onWritingDone).toHaveBeenCalledWith(1);expect(c.onWritingDone).toHaveBeenCalledTimes(1);
});
for(const input of ['touch','mouse'] as const)test(`國小 ${input} 媒體已橫放但變更事件延遲，放開不可判舊筆`,async()=>{
 const c=await open(),stale=latest(),count=writer().quiz.mock.calls.length;
 if(input==='touch')touch('touchstart',1);else mouse('mousedown');
 sideways=true;if(input==='touch')touch('touchend',0,document);else mouse('mouseup',0,0,document);
 expect(writer().quiz.mock.calls).toHaveLength(count+1);act(()=>stale.onComplete());expect(c.onWritingDone).not.toHaveBeenCalled();
});
test('國小轉直提示仍開啟，不可開始新筆也不可完成舊筆',async()=>{
 const c=await open(),stale=latest(),count=writer().quiz.mock.calls.length;touch('touchstart',1);
 const d=document.createElement('dialog');d.className='orientation-notice';d.open=true;document.body.append(d);
 touch('touchend',0,document);expect(writer().quiz.mock.calls).toHaveLength(count+1);act(()=>stale.onComplete());expect(c.onWritingDone).not.toHaveBeenCalled();
 expect(touch('touchstart',1).defaultPrevented).toBe(true);d.open=false;expect(touch('touchstart',1).defaultPrevented).toBe(false);touch('touchend',0,document);act(()=>latest().onComplete());expect(c.onWritingDone).toHaveBeenCalledTimes(1);
});
test('國小直放正常筆畫仍可完成',async()=>{const c=await open(),count=writer().quiz.mock.calls.length;expect(mouse('mousedown').defaultPrevented).toBe(false);mouse('mouseup',0,0,document);expect(writer().quiz.mock.calls).toHaveLength(count);act(()=>latest().onComplete());expect(c.onWritingDone).toHaveBeenCalledTimes(1);});
