import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import App from '../src/App';
import type { Lesson } from '../src/data/types';
import { type Progress } from '../src/progress/progress';

const lesson = (id: string): Lesson => JSON.parse(readFileSync(new URL(`../public/content/${id}.json`, import.meta.url), 'utf8'));
vi.mock('../src/data/load', () => ({
  loadIndex: async () => ({ grades: [], versions: [] }),
  loadLesson: async (id: string) => lesson(id),
}));
vi.mock('../src/progress/foreground-time', () => ({ trackForegroundTime: () => () => {} }));
vi.mock('../src/art/Art', () => ({ Art: () => null, ArtStars: () => null, ScreenBg: () => null, lessonArtId: () => '' }));
vi.mock('../src/components/ParentFeedback', () => ({ ParentFeedback: () => null }));
vi.mock('../src/speech/usePromptSpeech', () => ({ usePromptSpeech: () => () => {} }));
vi.mock('../src/speech/say', async (original) => ({ ...await original<object>(), say: vi.fn(), stopSaying: vi.fn(), unlockSpeech: vi.fn(), sayCompanionLine: vi.fn() }));
vi.mock('../src/support/events', async (original) => ({ ...await original<object>(), maybeFirstComplete: vi.fn() }));

let dom: JSDOM | undefined;
let root: Root | undefined;
const cases = Array.from({ length: 10 }, (_, i) => lesson(`bpmf-${String(i + 1).padStart(2, '0')}`))
  .flatMap(l => l.chars.map(c => ({ id: l.id, char: c.char })));
async function open(id: string, char: string, step: string) {
  dom = new JSDOM('<div id="root"></div>', {
    url: `https://example.test/#/lesson/${id}/char/${encodeURIComponent(char)}/${step}`,
    virtualConsole: new VirtualConsole(), pretendToBeVisual: true,
  });
  for (const key of ['window', 'document', 'navigator', 'location', 'history', 'localStorage', 'HTMLElement', 'Element', 'Event', 'MouseEvent', 'requestAnimationFrame', 'cancelAnimationFrame', 'scrollY']) {
    vi.stubGlobal(key, key === 'window' ? dom.window : (dom.window as any)[key]);
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('__BUILD_TIME__', 'test');
  vi.spyOn(dom.window, 'scrollTo').mockImplementation(() => {});
  localStorage.setItem('bpmf-voice-note-seen', '1');
  root = createRoot(document.getElementById('root')!);
  await act(async () => root!.render(React.createElement(App)));
}
afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  dom?.window.close();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  root = undefined;
  dom = undefined;
});
test.each(cases.flatMap(c => ['word','sentence'].map(step => ({...c, step}))))('$id $char 不存在的 $step 不可記成已學', async ({id,char,step}) => {
  await open(id,char,step);
  // Even if the old screen offers a next button, exercise it to catch
  // the actual progress corruption, then assert the guard and return.
  const next = document.querySelector<HTMLButtonElement>('[data-testid="btn-next"]');
  if (next && !next.disabled) await act(async () => next.click());
  const saved: Progress = JSON.parse(localStorage.getItem('bpmf-progress') ?? '{}');
  expect(saved.chars?.[id]?.[char]?.learnedAt).toBeUndefined();
  expect(next).toBeNull();
  const back = [...document.querySelectorAll('button')].find(b => b.textContent?.trim() === '回地圖');
  expect(back).toBeDefined();
  await act(async () => back!.click());
  expect(location.hash).toBe(`#/lesson/${id}`);
  expect(document.querySelector('.map-title')).not.toBeNull();
});
test.each([cases[0], cases[cases.length - 1]])('$id $char 合法圖像記憶仍可進入並有下一步', async ({id,char}) => {
  await open(id,char,'image');
  expect(document.querySelector('[data-testid="image-memory"]')).not.toBeNull();
  const next = document.querySelector<HTMLButtonElement>('[data-testid="btn-next"]')!;
  expect(next.disabled).toBe(false);
  // Image route is an ordinary, real step; the next button must exist.
});
