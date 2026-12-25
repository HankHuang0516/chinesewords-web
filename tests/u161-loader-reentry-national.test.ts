import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../src/App';

// 看板 #1056（qa-playbook issue #177）：索引或教材 404 後，回首頁或
// 換同課的頁不能停在載入中，必須重新觸發載入。
const ctx = vi.hoisted(() => ({ indexCalls: 0, lessonCalls: 0, indexFails: 0, lessonFails: 0 }));
const index = { grades: [{ grade: 1, open: true, terms: [{ lessons: [{ id: 'k1-01', ready: true }] }] }] };
const lesson = { id: 'k1-01', chars: [{ char: '人', words: [], sentences: [] }], quizzes: [], quizBank: [], story: { pages: [] } };
vi.mock('../src/data/load', () => ({
  loadIndex: async () => { ctx.indexCalls++; if (ctx.indexFails-- > 0) throw new Error('404 index'); return index; },
  loadLesson: async () => { ctx.lessonCalls++; if (ctx.lessonFails-- > 0) throw new Error('404 lesson'); return lesson; },
}));
vi.mock('../src/progress/foreground-time', () => ({ trackForegroundTime: () => () => {} }));
vi.mock('../src/art/Art', () => ({ Art: () => null, ArtStars: () => null, ScreenBg: () => null }));
vi.mock('../src/art/preload-quiz-phone', () => ({ useQuizPhoneBackground: () => true }));
vi.mock('../src/speech/voice-library', () => ({ preloadVoice: () => {} }));
vi.mock('../src/speech/say', () => ({ stopSaying: () => {}, unlockSpeech: () => {} }));
vi.mock('../src/screens/Home', () => ({ Home: () => React.createElement('div', { 'data-testid': 'home' }) }));
vi.mock('../src/screens/LessonMap', () => ({
  LessonMap: () => React.createElement('div', { 'data-testid': 'map' }),
  nextStationAfter: () => undefined, quizUnlocked: () => true, storyUnlocked: () => true,
}));
vi.mock('../src/screens/CharFlow', () => ({ CharFlow: () => React.createElement('div', { 'data-testid': 'char' }) }));
vi.mock('../src/screens/Quiz', () => ({ Quiz: () => React.createElement('div', { 'data-testid': 'quiz' }), clearQuizReturn: () => {} }));
vi.mock('../src/screens/QuizBank', () => ({ QuizBank: () => React.createElement('div', { 'data-testid': 'quiz-bank' }), clearQuizBankReturn: () => {} }));
vi.mock('../src/screens/Storybook', () => ({ Storybook: () => React.createElement('div', { 'data-testid': 'story' }) }));
vi.mock('../src/screens/Settings', () => ({ Settings: () => React.createElement('div', { 'data-testid': 'settings' }) }));
vi.mock('../src/screens/About', () => ({ About: () => null }));
vi.mock('../src/screens/ParentRecords', () => ({ ParentRecords: () => null }));
vi.mock('../src/screens/ExamReview', () => ({ ExamReview: () => null }));
vi.mock('../src/components/QaJumpMenu', () => ({ QaJumpMenu: () => null }));
vi.mock('../src/components/QaBadge', () => ({ QaBadge: () => null }));
vi.mock('../src/components/OverlayScrollbar', () => ({ OverlayScrollbar: () => null }));
vi.mock('../src/components/RestReminder', () => ({ RestReminder: () => null }));
vi.mock('../src/components/OrientationNotice', () => ({ OrientationNotice: () => null }));
vi.mock('../src/ui/UiShowcase', () => ({ UiShowcase: () => null }));

let root: Root | undefined, dom: JSDOM | undefined;
const q = (id: string) => document.querySelector(`[data-testid="${id}"]`);
async function open(hash: string) {
  dom = new JSDOM('<div id="root"></div>', { url: `https://example.test/${hash}`, pretendToBeVisual: true, virtualConsole: new VirtualConsole() });
  for (const name of ['window', 'document', 'navigator', 'location', 'history', 'localStorage', 'HTMLElement', 'Element', 'Event', 'MouseEvent', 'MutationObserver', 'requestAnimationFrame', 'cancelAnimationFrame', 'scrollY', 'scrollTo']) {
    const v = name === 'window' ? dom.window : (dom.window as any)[name];
    vi.stubGlobal(name, typeof v === 'function' && ['requestAnimationFrame', 'cancelAnimationFrame', 'scrollTo'].includes(name) ? v.bind(dom.window) : v);
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('scrollTo', () => {});
  Object.defineProperty(dom.window, 'matchMedia', { value: (query: string) => ({ matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {} }) });
  ctx.indexCalls = 0; ctx.lessonCalls = 0;
  root = createRoot(document.getElementById('root')!);
  await act(async () => root!.render(React.createElement(App)));
}
async function goto(hash: string) {
  await act(async () => {
    history.pushState(null, '', hash);
    window.dispatchEvent(new dom!.window.HashChangeEvent('hashchange'));
  });
}
afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  dom?.window.close(); vi.restoreAllMocks(); vi.unstubAllGlobals();
  root = undefined; dom = undefined; ctx.indexFails = 0; ctx.lessonFails = 0;
});

test('索引404後按回首頁重新載入索引', async () => {
  ctx.indexFails = 1;
  await open('#/');
  expect(q('btn-error-home')).not.toBeNull();
  await act(async () => (q('btn-error-home') as HTMLButtonElement).click());
  expect(ctx.indexCalls).toBe(2);
  expect(q('home')).not.toBeNull();
  expect(q('clay-loading')).toBeNull();
});

test('索引404後換頁再回首頁重新載入索引', async () => {
  ctx.indexFails = 1;
  await open('#/lesson/k1-01');
  expect(q('btn-error-home')).not.toBeNull();
  await goto('#/settings');
  await goto('#/');
  expect(ctx.indexCalls).toBeGreaterThanOrEqual(2);
  expect(q('home')).not.toBeNull();
  expect(q('clay-loading')).toBeNull();
});

test('教材404後回首頁再進同課重新載入', async () => {
  ctx.lessonFails = 1;
  await open('#/lesson/k1-01');
  expect(q('btn-error-home')).not.toBeNull();
  await act(async () => (q('btn-error-home') as HTMLButtonElement).click());
  expect(q('home')).not.toBeNull();
  await goto('#/lesson/k1-01');
  expect(ctx.lessonCalls).toBe(2);
  expect(q('map')).not.toBeNull();
  expect(q('clay-loading')).toBeNull();
});

test('教材404後換同課生字頁重新載入', async () => {
  ctx.lessonFails = 1;
  await open('#/lesson/k1-01');
  expect(q('btn-error-home')).not.toBeNull();
  await goto('#/lesson/k1-01/char/%E4%BA%BA/stroke');
  expect(ctx.lessonCalls).toBe(2);
  expect(q('char')).not.toBeNull();
  expect(q('clay-loading')).toBeNull();
});

test('教材404後換同課故事頁重新載入', async () => {
  ctx.lessonFails = 1;
  await open('#/lesson/k1-01/quiz/0');
  expect(q('btn-error-home')).not.toBeNull();
  await goto('#/lesson/k1-01/story');
  expect(ctx.lessonCalls).toBe(2);
  expect(q('story')).not.toBeNull();
  expect(q('clay-loading')).toBeNull();
});
