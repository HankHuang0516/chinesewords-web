import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../src/App';

vi.mock('../src/data/load', () => ({
  loadIndex: async () => ({ grades: [], versions: [] }),
  loadLesson: async () => { throw new Error('unexpected lesson request'); },
}));
vi.mock('../src/progress/foreground-time', () => ({ trackForegroundTime: () => () => {} }));
vi.mock('../src/art/Art', () => ({ Art: () => null, ArtStars: () => null, ScreenBg: () => null }));
vi.mock('../src/components/ParentFeedback', () => ({ ParentFeedback: () => null }));

let dom: JSDOM | undefined;
let root: Root | undefined;
let errors: Error[] = [];

async function open(hash: string) {
  errors = [];
  const console = new VirtualConsole();
  console.on('jsdomError', error => errors.push(error));
  dom = new JSDOM('<div id="root"></div>', {
    url: 'https://example.test/' + hash,
    virtualConsole: console,
    pretendToBeVisual: true,
  });
  for (const name of ['window', 'document', 'navigator', 'location', 'history', 'localStorage', 'HTMLElement', 'Element', 'Event', 'MouseEvent', 'requestAnimationFrame', 'cancelAnimationFrame', 'scrollY']) {
    vi.stubGlobal(name, name === 'window' ? dom.window : (dom.window as any)[name]);
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('__BUILD_TIME__', 'test');
  vi.spyOn(dom.window, 'scrollTo').mockImplementation(() => {});
  localStorage.setItem('bpmf-voice-note-seen', '1');
  root = createRoot(document.getElementById('root')!);
  await act(async () => { root!.render(React.createElement(App)); });
}
function home() {
  expect(document.querySelector('h1')?.textContent).toContain('幼稚園ㄅㄆㄇ');
  expect(document.querySelector('[data-testid="btn-settings"]')).not.toBeNull();
}
async function navigate(hash: string) {
  await act(async () => {
    history.pushState({}, '', hash);
    window.dispatchEvent(new dom!.window.HashChangeEvent('hashchange'));
  });
}
afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  dom?.window.close();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  root = undefined; dom = undefined;
});

test.each(['#/lesson/bpmf-01/char/%E3%84', '#/lesson/%ZZ'])('不完整網址 %s 仍能開首頁', async hash => {
  await open(hash);
  home();
  expect(errors).toEqual([]);
});
test('已開家長頁再遇錯誤網址，回首頁且設定可操作', async () => {
  await open('#/parent');
  expect(document.body.textContent).toContain('匯出進度');
  await navigate('#/lesson/bpmf-01/char/%');
  expect(errors).toEqual([]);
  home();
  await act(async () => (document.querySelector('[data-testid="btn-settings"]') as HTMLButtonElement).click());
  expect(document.body.textContent).toContain('語音速度');
});
test('有效編碼網址仍進家長頁，不一律回首頁', async () => {
  await open('#/%70arent');
  expect(document.body.textContent).toContain('匯出進度');
  expect(errors).toEqual([]);
});
