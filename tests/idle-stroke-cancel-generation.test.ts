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
