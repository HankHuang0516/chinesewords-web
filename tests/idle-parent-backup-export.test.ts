import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../src/App';

vi.mock('../src/data/load', () => ({
  loadIndex: async () => ({ grades: [], versions: [] }),
  loadLesson: async () => { throw new Error('not needed'); },
}));
vi.mock('../src/progress/foreground-time', () => ({ trackForegroundTime: () => () => {} }));
vi.mock('../src/art/Art', () => ({ Art: () => null, ArtStars: () => null, ScreenBg: () => null }));
vi.mock('../src/components/ParentFeedback', () => ({ ParentFeedback: () => null }));

let dom: JSDOM | undefined;
let root: Root | undefined;
const key = 'bpmf-progress';
const original = { version: 1, chars: {}, quizStars: { 'bpmf-01': [3] }, quizMistakes: [], storyRead: {}, totalSeconds: 120, supporterConfirmed: true };

async function open() {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/#/parent' });
  for (const name of ['window', 'document', 'navigator', 'location', 'history', 'localStorage', 'HTMLElement', 'Element', 'Event', 'MouseEvent']) {
    vi.stubGlobal(name, name === 'window' ? dom.window : (dom.window as any)[name]);
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  localStorage.setItem(key, JSON.stringify(original));
  root = createRoot(document.getElementById('root')!);
  await act(async () => { root!.render(React.createElement(App)); });
}

async function exportBackup() {
  const captured: Blob[] = [];
  vi.stubGlobal('URL', { createObjectURL: (blob: Blob) => { captured.push(blob); return 'blob:backup'; }, revokeObjectURL: () => {} });
  const click = vi.spyOn(dom!.window.HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  click.mockClear();
  const button = [...document.querySelectorAll('button')].find(el => el.textContent?.trim() === '匯出進度');
  expect(button).toBeTruthy();
  await act(async () => button!.click());
  expect(click).toHaveBeenCalledTimes(1);
  expect(captured).toHaveLength(1);
  return JSON.parse(await captured[0].text());
}

afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  dom?.window.close();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  root = undefined; dom = undefined;
});

test('家長頁已開啟，另一分頁新增進度後匯出最新紀錄', async () => {
  await open();
  expect(document.body.textContent).toContain('2 分鐘');
  const latest = { ...original, totalSeconds: 180, quizStars: { 'bpmf-01': [3, 2] } };
  localStorage.setItem(key, JSON.stringify(latest));
  expect(await exportBackup()).toEqual({...latest, backupApp:'bpmf'});
});

test('另一分頁清除紀錄後，舊家長頁匯出不能復活舊星星', async () => {
  await open();
  const latest = { ...original, totalSeconds: 0, quizStars: {} };
  localStorage.setItem(key, JSON.stringify(latest));
  expect(await exportBackup()).toEqual({...latest, backupApp:'bpmf'});
});

test('一般匯出及儲存讀取拒絕時仍可備份目前頁面紀錄', async () => {
  await open();
  expect(await exportBackup()).toEqual({...original, backupApp:'bpmf'});
  vi.spyOn(dom!.window.Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('storage read denied'); });
  expect(await exportBackup()).toEqual({...original, backupApp:'bpmf'});
});
