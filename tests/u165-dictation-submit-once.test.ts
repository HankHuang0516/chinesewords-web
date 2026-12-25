import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../src/App';
import { DictationRecall } from '../src/screens/DictationRecall';
import { createSession } from '../src/exam-review/review';
import { emptyProgress, recordDictation } from '../src/progress/progress';
import lessonFixture from '../public/content/k1-01.json';
import type { Lesson } from '../src/data/types';

vi.mock('../src/data/load', async () => {
  const { default: index } = await import('../public/content/index.json');
  const { default: lesson } = await import('../public/content/k1-01.json');
  return { loadIndex: async () => index, loadLesson: async (id: string) => {
    if (id !== lesson.id) throw new Error('not fixture');
    return lesson;
  } };
});
vi.mock('../src/progress/foreground-time', () => ({ trackForegroundTime: () => () => {} }));
vi.mock('../src/art/Art', async (io) => ({ ...await io<typeof import('../src/art/Art')>(), Art: () => null, ArtStars: () => null, ScreenBg: () => null }));
vi.mock('../src/components/ParentFeedback', () => ({ ParentFeedback: () => null }));
vi.mock('../src/components/GestureGuide', () => ({ GestureGuide: () => null }));
vi.mock('../src/speech/voice-library', async (io) => ({ ...await io<typeof import('../src/speech/voice-library')>(), preloadVoice: () => {} }));
vi.mock('../src/speech/say', async (io) => ({ ...await io<typeof import('../src/speech/say')>(), say: vi.fn(), sayDictationChar: vi.fn(), sayDictationPrompt: vi.fn(), sayFeedback: vi.fn(), stopSaying: vi.fn(), unlockSpeech: vi.fn(), hasTaiwanVoice: () => true }));
vi.mock('../src/fx/celebrate', async (io) => ({ ...await io<typeof import('../src/fx/celebrate')>(), celebrate: vi.fn() }));

const lesson = lessonFixture as unknown as Lesson;
const key = 'chinesewords-progress';
let dom: JSDOM | undefined;
let root: Root | undefined;
const el = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
const must = (id: string) => { const node = el(id); expect(node, id).not.toBeNull(); return node!; };
const saved = () => JSON.parse(localStorage.getItem(key)!);
function click(id: string, twice = false) {
  const node = must(id);
  act(() => { node.click(); if (twice) node.click(); });
}
async function open(exam: boolean) {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/#/exam-review', virtualConsole: new VirtualConsole(), pretendToBeVisual: true });
  for (const name of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent','MutationObserver','requestAnimationFrame','cancelAnimationFrame','scrollY','scrollTo']) {
    const v = name === 'window' ? dom.window : (dom.window as any)[name];
    vi.stubGlobal(name, typeof v === 'function' && ['requestAnimationFrame','cancelAnimationFrame','scrollTo'].includes(name) ? v.bind(dom.window) : v);
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('scrollTo', () => {});
  vi.spyOn(dom.window, 'scrollTo').mockImplementation(() => {});
  Object.defineProperty(dom.window, 'matchMedia', { value: (query: string) => ({ matches:false, media: query, addEventListener:()=>{}, removeEventListener:()=>{} }) });
  localStorage.setItem('chinesewords-voice-note-seen','1');
  const p = emptyProgress();
  const chosen = lesson.chars.slice(0, 2);
  const session = createSession('kangxuan',1,'上','custom',{from:1,to:1},chosen.map(c=>({char:c.char,lessonId:lesson.id,lesson:1})),42,[1]);
  localStorage.setItem(key, JSON.stringify(exam ? {...p,examSession:session} : p));
  const onNext = vi.fn();
  const data = chosen[0];
  const onResult = vi.fn((score: number) => localStorage.setItem(key, JSON.stringify(recordDictation(saved(),lesson.id,data.char,score,false))));
  root = createRoot(document.getElementById('root')!);
  await act(async () => root!.render(exam ? React.createElement(App) : React.createElement(DictationRecall,{ data,guideKey:'test',guideSeen:true,onGuideSeen:()=>{},isRepeat:false,canReappear:true,onResult,onNext,onBackToMap:()=>{} })));
  if (exam) await act(async () => must('exam-resume').click());
  must('dictation-board');
  return { data,onResult,onNext,session };
}
function draw(data: Lesson['chars'][number]) {
  const board = must('dictation-board');
  Object.defineProperty(board,'setPointerCapture',{value:vi.fn()});
  vi.spyOn(board,'getBoundingClientRect').mockReturnValue({x:0,y:0,left:0,right:100,top:0,bottom:100,width:100,height:100,toJSON:()=>({})});
  const pointer = (type:string,x:number,y:number) => {
    const e = new dom!.window.MouseEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,button:0});
    Object.defineProperties(e,{pointerId:{value:1},isPrimary:{value:true},pointerType:{value:'touch'}});
    act(()=>board.dispatchEvent(e));
  };
  for (const stroke of data.hanziWriter.medians) {
    const [[x,y],...rest] = stroke;
    pointer('pointerdown',x/1024*100,(900-y)/1024*100);
    for(const [xx,yy] of rest) pointer('pointermove',xx/1024*100,(900-yy)/1024*100);
    pointer('pointerup',x/1024*100,(900-y)/1024*100);
  }
}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.restoreAllMocks();vi.unstubAllGlobals();root=undefined;dom=undefined;});

test('白紙默寫同一事件輪重疊交卷只記一次實際進度',async()=>{
  const {data,onResult}=await open(false);
  draw(data);click('btn-dictation-submit',true);
  const attempts=saved().dictation[lesson.id][data.char].attempts;
  console.log('重疊交卷 attempts',attempts,'callbacks',onResult.mock.calls.length);
  expect(attempts).toBe(1);expect(onResult).toHaveBeenCalledTimes(1);
  expect(el('dictation-score')).not.toBeNull();
});
test('總複習同一事件輪重疊交卷不誤報外部分頁更新',async()=>{
  const {session}=await open(true);
  draw(lesson.chars.find(c=>c.char===session.queue[0])!);
  click('btn-dictation-submit',true);
  console.log('重疊總複習交卷 cursor',saved().examSession.cursor,'result',!!el('dictation-score'),'select',!!el('exam-select'));
  expect(saved().examSession.cursor).toBe(1);expect(el('dictation-score')).not.toBeNull();expect(el('exam-select')).toBeNull();
  click('btn-dictation-next');expect(el('exam-progress')?.textContent).toContain('第 2 個字');
});
test('總複習同一事件輪重疊下一個字不退回舊游標',async()=>{
  const {session}=await open(true);
  draw(lesson.chars.find(c=>c.char===session.queue[0])!);
  click('btn-dictation-submit');expect(saved().examSession.cursor).toBe(1);
  click('btn-dictation-next',true);
  console.log('重疊下一個字',el('exam-progress')?.textContent,'saved cursor',saved().examSession.cursor);
  expect(el('exam-progress')?.textContent).toContain('第 2 個字');
  expect(must('dictation-board').dataset.phase).toBe('writing');
});
test('空白提醒後可正常寫字交卷，下一關只交棒一次',async()=>{
  const {data,onResult,onNext}=await open(false);
  click('btn-dictation-submit');
  expect(onResult).toHaveBeenCalledTimes(0);
  expect(document.querySelector('.dictation-prompt')?.textContent).toContain('還沒寫字喔');
  draw(data);click('btn-dictation-submit');
  expect(onResult).toHaveBeenCalledTimes(1);
  click('btn-dictation-next',true);
  console.log('重疊下一關 callbacks',onNext.mock.calls.length);
  expect(onNext).toHaveBeenCalledTimes(1);
});
test('正常總複習兩題分別交卷及前進到結算',async()=>{
  const {session}=await open(true);
  for(const char of session.queue) {
    draw(lesson.chars.find(c=>c.char===char)!);
    click('btn-dictation-submit');
    expect(el('dictation-score')).not.toBeNull();
    click('btn-dictation-next');
  }
  expect(saved().examSession.cursor).toBe(2);expect(el('exam-round-end')).not.toBeNull();
  console.log('正常兩題結算 cursor',saved().examSession.cursor);
});
test('交卷後同一事件輪的清除不得擦掉已計分筆跡',async()=>{
  const {data}=await open(false);
  draw(data);
  const before=must('dictation-board').querySelectorAll('polyline').length;
  const submit=must('btn-dictation-submit'),clear=must('btn-dictation-clear');
  act(()=>{submit.click();clear.click()});
  const after=must('dictation-board').querySelectorAll('polyline').length;
  console.log('已計分筆跡',before,'→',after);
  expect(before).toBeGreaterThan(0);expect(after).toBe(before);expect(el('dictation-score')).not.toBeNull();
});
test('交卷後同一事件輪的指標不得寫進已計分畫面',async()=>{
  const {data}=await open(false);
  draw(data);
  const board=must('dictation-board');
  const before=board.querySelectorAll('polyline').length;
  const emit=(type:string,x:number,y:number)=>{
    const e=new dom!.window.MouseEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,button:0});
    Object.defineProperties(e,{pointerId:{value:1},isPrimary:{value:true},pointerType:{value:'touch'}});
    board.dispatchEvent(e);
  };
  act(()=>{must('btn-dictation-submit').click();emit('pointerdown',20,20);emit('pointermove',90,90);emit('pointerup',90,90);});
  const after=board.querySelectorAll('polyline').length;
  console.log('交卷後晚到筆跡',before,'→',after);
  expect(after).toBe(before);
});
