import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QuizBank, clearQuizBankReturn } from '../src/screens/QuizBank';
import { questionSequence } from '../src/data/question-sequence';
import type { Lesson } from '../src/data/types';
import fixture from '../public/content/hanlin-g4-b-l01.json';
import { sayFeedback, stopSaying } from '../src/speech/say';

vi.mock('../src/speech/say',()=>({say:vi.fn(),sayFeedback:vi.fn(),sayWrongCard:vi.fn(),stopSaying:vi.fn()}));
vi.mock('../src/art/Art',()=>({Art:()=>null,ScreenBg:()=>null}));
vi.mock('../src/components/MascotReaction',()=>({MascotReaction:()=>null}));

const source=fixture as unknown as Lesson;
const lesson={...source,quizBank:source.quizBank!.slice(0,2)};
const questions=questionSequence(lesson.quizBank!,i=>`${i.stem}|${i.answer}`,i=>i.stem);
let dom:JSDOM|undefined,root:Root|undefined;
const el=(id:string)=>document.querySelector<HTMLButtonElement>(`[data-testid="${id}"]`);
const must=(id:string)=>{const b=el(id);expect(b,id).not.toBeNull();return b!};
function choices(i:number) {
  expect(must('quiz-bank-stem').textContent).toBe(questions[i].stem);
  const bs=[...document.querySelectorAll<HTMLButtonElement>('[data-testid="quiz-bank-choice"]')];
  return {right:bs.find(b=>b.textContent===questions[i].answer)!,wrong:bs.find(b=>b.textContent!==questions[i].answer)!};
}
function click(b:HTMLElement){act(()=>b.click());}
async function open(next=true){
  dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
  for(const name of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent'])vi.stubGlobal(name,name==='window'?dom.window:(dom.window as any)[name]);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  vi.spyOn(dom.window,'scrollTo').mockImplementation(()=>{});
  clearQuizBankReturn();vi.mocked(sayFeedback).mockClear();vi.mocked(stopSaying).mockClear();
  const onBack=vi.fn(),onNextStage=vi.fn();
  root=createRoot(document.getElementById('root')!);
  await act(async()=>root!.render(React.createElement(QuizBank,{lesson,onBack,onNextStage:next?onNextStage:undefined})));
  return {onBack,onNextStage};
}
function finish(){for(let i=0;i<questions.length;i++){click(choices(i).right);click(must('btn-bank-next'));}expect(el('quiz-bank-finished')).not.toBeNull();}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.restoreAllMocks();vi.unstubAllGlobals();root=undefined;dom=undefined;clearQuizBankReturn();});

test('答對後同一事件輪晚到錯選不能同時顯示錯答案或播錯誤回饋',async()=>{
  await open();
  const {right,wrong}=choices(0);
  act(()=>{right.click();wrong.click()});
  const calls=vi.mocked(sayFeedback).mock.calls.map(c=>c[0]);
  console.log('答對後晚到錯選',calls,'紅框',wrong.classList.contains('quiz-bank-choice-wrong'));
  expect(calls).toEqual(['correct']);expect(right.classList.contains('quiz-bank-choice-correct')).toBe(true);expect(wrong.classList.contains('quiz-bank-choice-wrong')).toBe(false);
});
test('同一事件輪重疊答對只回饋一次',async()=>{
  await open();const {right}=choices(0);
  act(()=>{right.click();right.click()});
  const calls=vi.mocked(sayFeedback).mock.calls.map(c=>c[0]);
  console.log('重疊答對回饋',calls);
  expect(calls).toEqual(['correct']);
});
test('最後一題同一事件輪重疊完成只播一次完成提示',async()=>{
  await open();click(choices(0).right);click(must('btn-bank-next'));click(choices(1).right);
  vi.mocked(sayFeedback).mockClear();const next=must('btn-bank-next');act(()=>{next.click();next.click()});
  const calls=vi.mocked(sayFeedback).mock.calls.map(c=>c[0]);
  console.log('重疊完成回饋',calls);
  expect(calls).toEqual(['complete']);expect(el('quiz-bank-finished')).not.toBeNull();
});
test('完成畫面先點再玩一次即開新輪 不讓晚到下一關離開',async()=>{
  const {onNextStage}=await open();finish();
  const replay=must('btn-bank-replay'),next=must('btn-bank-next-stage');
  act(()=>{replay.click();next.click()});
  console.log('再玩一次後晚到下一關',onNextStage.mock.calls.length,must('quiz-bank-progress').textContent);
  expect(onNextStage).not.toHaveBeenCalled();expect(must('quiz-bank-progress').textContent).toContain('第 1 題');expect(must('btn-bank-next').disabled).toBe(true);
});
test('完成畫面重疊下一關只交棒一次',async()=>{
  const {onNextStage}=await open();finish();const next=must('btn-bank-next-stage');act(()=>{next.click();next.click()});
  console.log('重疊下一關',onNextStage.mock.calls.length);
  expect(onNextStage).toHaveBeenCalledTimes(1);
});
test('最後一站完成畫面重疊回地圖只交棒一次',async()=>{
  const {onBack}=await open(false);finish();const back=must('btn-bank-back-map');act(()=>{back.click();back.click()});
  console.log('重疊回地圖',onBack.mock.calls.length);
  expect(onBack).toHaveBeenCalledTimes(1);
});
test('正常答錯後修正、下一題、完成、再玩一次，新輪保持可答',async()=>{
  await open();const {right,wrong}=choices(0);click(wrong);expect(el('quiz-bank-feedback')).not.toBeNull();expect(must('btn-bank-next').disabled).toBe(true);
  click(right);expect(right.classList.contains('quiz-bank-choice-correct')).toBe(true);expect(wrong.classList.contains('quiz-bank-choice-wrong')).toBe(false);
  click(must('btn-bank-next'));click(choices(1).right);click(must('btn-bank-next'));click(must('btn-bank-replay'));
  expect(must('btn-bank-next').disabled).toBe(true);click(choices(0).right);expect(must('btn-bank-next').disabled).toBe(false);
  console.log('正常錯選、修正及重玩均可答');
});
test('先點下一關時晚到再玩一次不可清除返回完成頁',async()=>{
  const {onNextStage,onBack}=await open();finish();
  const replay=must('btn-bank-replay'),next=must('btn-bank-next-stage');
  act(()=>{next.click();replay.click()});
  expect(onNextStage).toHaveBeenCalledTimes(1);
  await act(async()=>root!.unmount());
  root=createRoot(document.getElementById('root')!);
  await act(async()=>root!.render(React.createElement(QuizBank,{lesson,onBack,onNextStage})));
  console.log('下一關後晚到重玩 返回完成頁',!!el('quiz-bank-finished'));
  expect(el('quiz-bank-finished')).not.toBeNull();
  click(must('btn-bank-replay'));expect(must('quiz-bank-progress').textContent).toContain('第 1 題');
});
