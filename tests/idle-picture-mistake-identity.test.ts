import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../src/App';
import lesson from '../public/content/bpmf-01.json';
import { pictureQuizQuestions } from '../src/data/picture-quiz';
import type { Lesson } from '../src/data/types';
import { deserializeProgress, serializeProgress } from '../src/progress/backup';
import { repWord } from '../src/data/picture-quiz';

const fixtures = vi.hoisted(() => ({ changed: false }));
vi.mock('../src/data/load', async () => {
  const { default: index } = await import('../public/content/index.json');
  const { default: first } = await import('../public/content/bpmf-01.json');
  const grade = index.grades[0];
  return {
    loadIndex: async () => ({ ...index, grades: [{ ...grade, terms: [{ ...grade.terms[0], lessons: [grade.terms[0].lessons[0]] }] }] }),
    loadLesson: async () => fixtures.changed ? { ...first, groups: [[...first.groups[0].slice(1), first.groups[0][0]]], chars: [...first.chars.slice(1), first.chars[0]] } : first,
  };
});
vi.mock('../src/art/Art', () => ({ Art: () => null, ArtStars: () => null, ScreenBg: () => null, lessonArtId: () => '' }));
vi.mock('../src/components/ParentFeedback', () => ({ ParentFeedback: () => null }));
vi.mock('../src/components/YuanyuanFigure', () => ({ YuanyuanFigure: () => null, abilityAction: () => 'idle' }));
vi.mock('../src/components/CompanionBubble', () => ({ CompanionBubble: () => null, useCompanionLine: () => ({}), nextCompanionLine: () => ({}) }));
vi.mock('../src/speech/say', () => ({ say: vi.fn(), preparePromptSpeech: vi.fn().mockResolvedValue(undefined), sayFeedback: vi.fn(), stopSaying: vi.fn(), unlockSpeech: vi.fn(), sayCompanionLine: vi.fn(), hasTaiwanVoice: () => true }));
vi.mock('../src/fx/celebrate', () => ({ celebrate: vi.fn() }));
vi.mock('../src/support/events', () => ({ maybeFirstComplete: vi.fn(), paySuccess: vi.fn() }));
vi.mock('../src/progress/foreground-time', () => ({ trackForegroundTime: () => () => {} }));

let dom: JSDOM | undefined;
let root: Root | undefined;
const qs = pictureQuizQuestions(lesson as unknown as Lesson, 0);
const key = 'bpmf-progress';
const select = (testId: string) => document.querySelector<HTMLButtonElement>(`[data-testid="${testId}"]`)!;
const right = (i: number) => document.querySelector<HTMLButtonElement>(`[data-testid="picquiz-option"][data-char="${qs[i].target.char}"]`)!;
const wrong = (i: number) => [...document.querySelectorAll<HTMLButtonElement>('[data-testid="picquiz-option"]')].find(b => b.dataset.char !== qs[i].target.char)!;
const click = (b: HTMLButtonElement) => act(() => b.click());
function saved() {
  const p = JSON.parse(localStorage.getItem(key)!);
  return { stars: p.quizStars['bpmf-01'][10] ?? 0, mistakes: p.quizMistakes.filter((m: any) => m.lessonId === 'bpmf-01' && m.quizIndex === 10) };
}
async function renderApp() {
  root = createRoot(document.getElementById('root')!);
  await act(async () => root!.render(React.createElement(App)));
}
async function open(legacy = false) {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/#/lesson/bpmf-01', virtualConsole: new VirtualConsole(), pretendToBeVisual: true });
  for (const k of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent','requestAnimationFrame','cancelAnimationFrame','scrollY','scrollTo']) {
    const v = k === 'window' ? dom.window : (dom.window as any)[k];
    vi.stubGlobal(k, typeof v === 'function' && ['requestAnimationFrame','cancelAnimationFrame','scrollTo'].includes(k) ? v.bind(dom.window) : v);
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.spyOn(dom.window, 'scrollTo').mockImplementation(() => {});
  vi.stubGlobal('scrollTo', () => {});
  localStorage.setItem('bpmf-voice-note-seen','1');
  localStorage.setItem(key, JSON.stringify({
    version:1,totalSeconds:0,chars:{'bpmf-01':Object.fromEntries(['ㄅ','ㄆ','ㄇ'].map(c=>[c,{learnedAt:'2026-01-01T00:00:00Z',writeCount:1,mistakes:0}]))},
    quizStars:{'bpmf-01':[3]},quizMistakes:legacy ? [{lessonId:'bpmf-01',quizIndex:10,itemIndex:1,chose:'ㄇ',at:'2026-12-23T10:00:00Z'},{lessonId:'bpmf-01',quizIndex:10,itemIndex:0,chose:'ㄇ',at:'2026-12-23T10:00:00Z'}] : [],storyRead:{},
  }));
  await renderApp();
  if (legacy) return;
  await act(async () => select('picquiz-station').click());
  expect(select('btn-picquiz-next').disabled).toBe(true);
}
async function parentRowsAfterReload() {
  await act(async () => root!.unmount());
  root = undefined;
  history.replaceState(null, '', '#/parent');
  await renderApp();
  return document.querySelectorAll('[data-testid="parent-lesson"][data-lesson="bpmf-01"] [data-testid="parent-picture-mistake"]').length;
}
afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  dom?.window.close();
  vi.restoreAllMocks(); vi.unstubAllGlobals();
  root = undefined; dom = undefined; fixtures.changed = false;
});

test('舊版第二題題型與符號已經重排，不將舊題誤報為現在的題目；第一題仍明確', async () => {
  await open(true);
  await parentRowsAfterReload();
  const rows = [...document.querySelectorAll('[data-testid="parent-lesson"][data-lesson="bpmf-01"] [data-testid="parent-mistake"]')].map(x=>x.textContent);
  console.log('legacy rows', rows);
  expect(rows).toHaveLength(2);
  expect(rows[0]).toContain('無法確認原題');
  expect(rows[0]).not.toContain('答案是');
  expect(rows[1]).toContain('爸爸');
  expect(rows[1]).toContain('答案是「ㄅ」');
  expect(saved().mistakes).toHaveLength(2);
});
test.each([1, 3])('新錯題索引 %i儲存實際題型與答案，匯出匯入且題序更動後家長仍看到當時原題', async (i) => {
  await open();
  const q = qs[i];
  let chosen = '';
  for(let n=0;n<qs.length;n++) {
    if(n===i) {const el=wrong(n); chosen=el.getAttribute('aria-label')!;click(el);}
    click(right(n));click(select('btn-picquiz-next'));
  }
  const p=saved();
  console.log('new mistake',p.mistakes[0]);
  expect(p.stars).toBe(2); expect(p.mistakes).toHaveLength(1);
  const snapshot = {kind:q.kind,targetSymbol:q.target.char,targetWord:repWord(q.target.say),choseLabel:chosen};
  expect(p.mistakes[0].pictureQuestion).toEqual(snapshot);
  const imported=deserializeProgress(serializeProgress(JSON.parse(localStorage.getItem(key)!)));
  expect((imported.quizMistakes[0] as any).pictureQuestion).toEqual(snapshot);
  localStorage.setItem(key,serializeProgress(imported));
  fixtures.changed=true;
  await parentRowsAfterReload();
  const row=document.querySelector('[data-testid="parent-picture-mistake"]')?.textContent;
  console.log('restored row',row);
  expect(row).toContain(q.kind==='pic-to-sym' ? '看圖找符號' : '聽音選圖');
  expect(row).toContain(`選了「${chosen}」`);
  expect(row).toContain(`答案是「${q.kind==='pic-to-sym' ? q.target.char : repWord(q.target.say)}」`);
});

test('損壞的快照保留錯題但不回退猜原題', async () => {
  await open(true);
  const p=JSON.parse(localStorage.getItem(key)!);
  p.quizMistakes[1].pictureQuestion={kind:'pic-to-sym',targetSymbol:'ㄅ',targetWord:'爸爸',choseLabel:null};
  localStorage.setItem(key,JSON.stringify(p));
  await parentRowsAfterReload();
  const rows=[...document.querySelectorAll('[data-testid="parent-lesson"][data-lesson="bpmf-01"] [data-testid="parent-mistake"]')].map(x=>x.textContent);
  expect(rows).toHaveLength(2);
  expect(rows[1]).toContain('無法確認原題');
  expect(rows[1]).not.toContain('答案是');
  expect(saved().mistakes).toHaveLength(2);
});
