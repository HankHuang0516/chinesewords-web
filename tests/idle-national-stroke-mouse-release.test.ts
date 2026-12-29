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

function mouse(type:string,button=0,buttons=1,target:EventTarget=host()){
 const event=new dom!.window.MouseEvent(type,{bubbles:true,cancelable:true,button,buttons});
 act(()=>target.dispatchEvent(event));return event;
}
for(const button of [1,2])test(`國小主鍵筆畫進行中非主鍵 ${button} 放開不得提前判題`,async()=>{
 const c=await open();act(()=>latest().onMistake({strokeNum:0}));act(()=>latest().onCorrectStroke({strokeNum:0}));act(()=>vi.advanceTimersByTime(5));
 const stale=latest();const count=writer().quiz.mock.calls.length;
 mouse('mousedown',0,1);mouse('mousedown',button,button===1?5:3);mouse('mouseup',button,1,document);
 expect(writer().quiz.mock.calls).toHaveLength(count+1);expect(latest().quizStartStrokeNum).toBe(1);
 act(()=>stale.onComplete());expect(c.onWritingDone).not.toHaveBeenCalled();expect(board().getAttribute('data-phase')).toBe('quiz');
 mouse('mouseup',0,0,document);mouse('mousedown',0,1);mouse('mouseup',0,0,document);
 act(()=>latest().onComplete());expect(c.onWritingDone).toHaveBeenCalledWith(1);expect(c.onWritingDone).toHaveBeenCalledTimes(1);
});
