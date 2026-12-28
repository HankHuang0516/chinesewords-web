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
const click=(id:string)=>act(()=>document.querySelector<HTMLButtonElement>('[data-testid='+id+']')!.click());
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
 await act(async()=>root!.render(React.createElement(CharFlow,{lesson,data:lesson.chars[0],step:'stroke',onStepChange:vi.fn(),onBack:vi.fn(),onFinish:vi.fn(),onWritingDone})));
 act(()=>vi.advanceTimersByTime(250));expect(mocks.callbacks).toHaveLength(1);
 return onWritingDone;
}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.useRealTimers();vi.unstubAllGlobals();dom=undefined;root=undefined;});
test('快速再按筆順，舊取消回呼不得跳過新示範',async()=>{
 const done=await open();click('btn-replay');expect(mocks.callbacks).toHaveLength(2);
 finish(0,true);expect(phase()).toBe('animating');expect(done).not.toHaveBeenCalled();
 finish(1);expect(phase()).toBe('quiz');
});
test('舊動畫已完成但回呼延後收到，仍不能跳過新示範',async()=>{
 await open();click('btn-replay');finish(0,false);expect(phase()).toBe('animating');
 finish(1,false);expect(phase()).toBe('quiz');
});
test('描寫模式已按寫字，舊筆順成功回呼不能重新開啟描寫',async()=>{
 await open(true);click('btn-rewrite');expect(phase()).toBe('quiz');expect(mocks.quiz).toHaveBeenCalledTimes(1);
 finish(0,false);expect(mocks.quiz).toHaveBeenCalledTimes(1);expect(phase()).toBe('quiz');
});
test('動畫回報 canceled 不當成完成，新示範仍可正常完成',async()=>{
 await open();finish(0,true);expect(phase()).toBe('animating');
 click('btn-replay');finish(1,false);expect(phase()).toBe('quiz');
});
test('當前未被取消的筆順完成後正常開啟書寫',async()=>{
 await open();expect(phase()).toBe('animating');finish(0,false);expect(phase()).toBe('quiz');
});
