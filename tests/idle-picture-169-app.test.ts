import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../src/App';
import lesson from '../public/content/bpmf-01.json';
import { pictureQuizQuestions } from '../src/data/picture-quiz';
import type { Lesson } from '../src/data/types';

vi.mock('../src/data/load', async () => {
  const { default: index } = await import('../public/content/index.json');
  const { default: first } = await import('../public/content/bpmf-01.json');
  const grade = index.grades[0];
  return {
    loadIndex: async () => ({ ...index, grades: [{ ...grade, terms: [{ ...grade.terms[0], lessons: [grade.terms[0].lessons[0]] }] }] }),
    loadLesson: async () => first,
  };
});
vi.mock('../src/art/Art', () => ({ Art: () => null, ArtStars: () => null, ScreenBg: () => null, lessonArtId: () => '' }));
vi.mock('../src/components/ParentFeedback', () => ({ ParentFeedback: () => null }));
vi.mock('../src/components/YuanyuanFigure', () => ({ YuanyuanFigure: () => null, abilityAction: () => 'idle' }));
vi.mock('../src/components/CompanionBubble', () => ({ CompanionBubble: () => null, useCompanionLine: () => ({}), nextCompanionLine: () => ({}) }));
vi.mock('../src/speech/say', () => ({ say: vi.fn(), sayFeedback: vi.fn(), stopSaying: vi.fn(), unlockSpeech: vi.fn(), sayCompanionLine: vi.fn(), hasTaiwanVoice: () => true }));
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
async function open() {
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
    quizStars:{'bpmf-01':[3]},quizMistakes:[],storyRead:{},
  }));
  await renderApp();
  await act(async () => select('picquiz-station').click());
  expect(select('btn-picquiz-next').disabled).toBe(true);
}
function round(mode: 'normal' | 'double-finish' | 'correct-then-wrong') {
  for (let i = 0; i < qs.length; i++) {
    if (i === 0 && mode !== 'correct-then-wrong') click(wrong(i));
    if (i === 0 && mode === 'correct-then-wrong') {
      const a = right(i), b = wrong(i);
      act(() => { a.click(); b.click(); });
    } else click(right(i));
    const next = select('btn-picquiz-next');
    expect(next.disabled).toBe(false);
    if (i === qs.length - 1 && mode === 'double-finish') act(() => { next.click(); next.click(); });
    else click(next);
  }
  expect(document.querySelector('[data-testid="picquiz-finished"]')).not.toBeNull();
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
  root = undefined; dom = undefined;
});
test('同輪重疊完成：真實 App 存檔及家長重新掛載只有一筆錯題', async () => {
  await open(); round('double-finish');
  const p = saved(); const rows = await parentRowsAfterReload();
  console.log('double finish saved', p.stars, p.mistakes.length, 'parent rows', rows);
  expect(p.stars).toBe(2); expect(p.mistakes).toHaveLength(1); expect(rows).toBe(1);
});
test('同輪答對後重疊錯選：真實 App 三星且家長沒有錯題', async () => {
  await open(); round('correct-then-wrong');
  const p = saved(); const rows = await parentRowsAfterReload();
  console.log('correct then wrong saved', p.stars, p.mistakes.length, 'parent rows', rows);
  expect(p.stars).toBe(3); expect(p.mistakes).toHaveLength(0); expect(rows).toBe(0);
});
test('正常確實重玩兩輪：真實 App 保留兩筆不同回合的錯題', async () => {
  await open(); round('normal'); expect(saved().mistakes).toHaveLength(1);
  click(select('btn-picquiz-retry')); round('normal');
  const p = saved(); const rows = await parentRowsAfterReload();
  console.log('two rounds saved', p.stars, p.mistakes.length, 'parent rows', rows);
  expect(p.stars).toBe(2); expect(p.mistakes).toHaveLength(2); expect(rows).toBe(2);
});
