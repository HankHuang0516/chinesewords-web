import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../src/App';
import { applyScore, createSession } from '../src/exam-review/review';

vi.mock('../src/data/load', () => ({
  loadIndex: async () => ({ grades: [], versions: [] }),
  loadLesson: async () => { throw new Error('not needed'); },
}));
vi.mock('../src/progress/foreground-time', () => ({ trackForegroundTime: () => () => {} }));
vi.mock('../src/art/Art', async (importOriginal) => ({ ...await importOriginal<typeof import('../src/art/Art')>(), Art: () => null, ArtStars: () => null, ScreenBg: () => null }));
vi.mock('../src/components/ParentFeedback', () => ({ ParentFeedback: () => null }));
vi.mock('../src/speech/voice-library', async (importOriginal) => ({ ...await importOriginal<typeof import('../src/speech/voice-library')>(), preloadVoice: () => {} }));

const key = 'chinesewords-progress';
const legacyKey = 'chinesewords-exam-review-session';
const settingsKey = 'chinesewords-exam-review-settings';
const score = applyScore(createSession('kangxuan', 1, '上', 'custom', {from:0,to:0}, [
  {char:'一',lessonId:'k1-00',lesson:0}, {char:'二',lessonId:'k1-00',lesson:0},
], 42, [0]), '一', 100);
const original = {version:1,chars:{},dictation:{},quizStars:{'k1-00':[3,2]},quizMistakes:[],storyRead:{},totalSeconds:120,guidesSeen:{},supporterConfirmed:true};
const settings = {ranges:{},grade6Lesson9:true,customLessons:{'kangxuan|1|上':[0,2]}};
let dom: JSDOM | undefined;
let root: Root | undefined;
const read = () => JSON.parse(localStorage.getItem(key) ?? '{}');
const exam = () => read().examSession !== undefined ? read().examSession : JSON.parse(localStorage.getItem(legacyKey) ?? 'null');
async function click(text: string) {
  const b = [...document.querySelectorAll('button')].find(el => el.textContent?.trim() === text);
  expect(b, text).toBeTruthy();
  await act(async () => b!.click());
}
async function open(seed = true) {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/#/parent', pretendToBeVisual: true });
  for (const name of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent','MutationObserver','requestAnimationFrame','cancelAnimationFrame']) {
    vi.stubGlobal(name, name === 'window' ? dom.window : (dom.window as any)[name]);
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  Object.defineProperty(dom.window,'matchMedia',{value: (query: string)=>({matches:false,media:query,addEventListener:()=>{},removeEventListener:()=>{}})});
  if (seed) {
    localStorage.setItem(key, JSON.stringify(original));
    localStorage.setItem(legacyKey, JSON.stringify(score));
    localStorage.setItem(settingsKey, JSON.stringify(settings));
  }
  root = createRoot(document.getElementById('root')!);
  await act(async () => root!.render(React.createElement(App)));
}
afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  dom?.window.close();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  root=undefined; dom=undefined;
});

test('家長按確定清除：總複習分數及續寫位置一併清除，保留福利社及範圍', async () => {
  await open(); expect(exam()).toEqual(score);
  await click('清除進度'); await click('確定清除');
  console.log('clear: cursor before',score.cursor,'after',exam()?.cursor,'stars',JSON.stringify(read().quizStars));
  expect(exam()).toBeNull();
  expect(read().quizStars).toEqual({});
  expect(read().supporterConfirmed).toBe(true);
  expect(JSON.parse(localStorage.getItem(settingsKey)!)).toEqual(settings);
});
test('家長取消清除：保留已寫總複習', async () => {
  await open(); await click('清除進度'); await click('不要');
  expect(exam()).toEqual(score);
});
test('家長匯出下載 JSON：含總複習首次分數及續寫全欄位', async () => {
  await open();
  let blob: Blob | undefined;
  vi.spyOn(URL,'createObjectURL').mockImplementation((value) => {blob=value as Blob;return 'blob:backup';});
  vi.spyOn(URL,'revokeObjectURL').mockImplementation(()=>{});
  const download=vi.spyOn(dom!.window.HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});
  await click('匯出進度');
  expect(download).toHaveBeenCalledTimes(1);
  const data=JSON.parse(await blob!.text());
  console.log('export: keys',Object.keys(data).join(','),'cursor',data.examSession?.cursor);
  expect(data.examSession).toEqual(score);
  expect(data.quizStars).toEqual(original.quizStars);
});
test('新裝置家長選擇備份及確認匯入：恢復總複習成績和續寫位置', async () => {
  await open(false);
  const input=document.querySelector('input[type=file]') as HTMLInputElement;
  expect(input).toBeTruthy();
  const data=JSON.stringify({...original,examSession:score});
  Object.defineProperty(input,'files',{value:[{size:data.length,text:async()=>data}],configurable:true});
  await act(async()=>input.dispatchEvent(new Event('change',{bubbles:true})));
  await click('確認匯入');
  expect(document.body.textContent).toContain('已匯入學習進度。');
  console.log('import: restored cursor',exam()?.cursor,'stars',JSON.stringify(read().quizStars));
  expect(exam()).toEqual(score);
  expect(read().quizStars).toEqual(original.quizStars);
});
