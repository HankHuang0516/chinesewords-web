import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { LessonMap } from '../src/screens/LessonMap';
import { emptyProgress, markLearned, recordQuiz, type Progress } from '../src/progress/progress';
import type { Lesson } from '../src/data/types';
import { PICTURE_QUIZ_FIRST_INDEX } from '../src/data/picture-quiz';

vi.mock('../src/art/Art', () => ({ Art: () => null, ArtStars: () => null }));
vi.mock('../src/components/CompanionBubble', () => ({ CompanionBubble: () => null, useCompanionLine: () => ({}) }));
vi.mock('../src/components/YuanyuanFigure', () => ({ abilityAction: () => 'idle' }));
let dom: JSDOM | undefined;
let root: Root | undefined;
const lesson = (n: number): Lesson => JSON.parse(readFileSync(new URL(`../public/content/bpmf-${String(n).padStart(2,'0')}.json`, import.meta.url),'utf8'));
async function open(l: Lesson, p: Progress) {
  dom = new JSDOM('<div id="root"></div>',{url:'https://example.test/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
  for(const name of ['window','document','navigator','HTMLElement','Element','Event','MouseEvent','requestAnimationFrame','cancelAnimationFrame']) vi.stubGlobal(name,name==='window'?dom.window:(dom.window as any)[name]);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  const actions={onBack:vi.fn(),onOpenChar:vi.fn(),onOpenQuiz:vi.fn(),onOpenPicQuiz:vi.fn(),onOpenStory:vi.fn()};
  root=createRoot(document.getElementById('root')!);
  await act(async()=>{root!.render(React.createElement(LessonMap,{lesson:l,progress:p,...actions}));});
  return actions;
}
const next=()=>document.querySelector<HTMLButtonElement>('[aria-label="繼續這一課"]');
const allLearned=(l: Lesson)=>l.chars.reduce((p,c)=>markLearned(p,l.id,c.char),emptyProgress());
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.unstubAllGlobals();root=undefined;dom=undefined;});
test.each(Array.from({length:10},(_,i)=>i+1))('第 %i 關全數完成不應留下無作用的繼續按鈕，圖卡仍可重玩',async n=>{
  const l=lesson(n);
  const p=recordQuiz(recordQuiz(allLearned(l),l.id,0,3,[]),l.id,PICTURE_QUIZ_FIRST_INDEX,3,[]);
  const a=await open(l,p);
  expect(next()).toBeNull();
  const replay=document.querySelector<HTMLButtonElement>('[data-testid="picquiz-station"]')!;
  expect(replay.disabled).toBe(false);
  await act(async()=>replay.click());
  expect(a.onOpenPicQuiz).toHaveBeenCalledWith(0);
});
test('普通小測驗已完成，繼續只能帶到未完成的圖卡複習',async()=>{
  const l=lesson(1); const a=await open(l,recordQuiz(allLearned(l),l.id,0,3,[]));
  expect(next()).not.toBeNull();
  await act(async()=>next()!.click());
  expect(a.onOpenPicQuiz).toHaveBeenCalledWith(0);
  expect(a.onOpenQuiz).not.toHaveBeenCalled();
});
test('所有符號已學完但普通小測驗未完成，繼續進普通小測驗',async()=>{
  const l=lesson(1);const a=await open(l,allLearned(l));
  await act(async()=>next()!.click());
  expect(a.onOpenQuiz).toHaveBeenCalledWith(0);
  expect(a.onOpenPicQuiz).not.toHaveBeenCalled();
});
test('未學符號時，繼續帶到第一個符號而不是測驗',async()=>{
  const l=lesson(1);const a=await open(l,emptyProgress());
  await act(async()=>next()!.click());
  expect(a.onOpenChar).toHaveBeenCalledWith(l.chars[0].char);
  expect(a.onOpenQuiz).not.toHaveBeenCalled();
});
