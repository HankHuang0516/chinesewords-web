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
const replacement = { version: 1, chars: {}, quizStars: { 'bpmf-01': [1] }, quizMistakes: [], storyRead: {}, totalSeconds: 60 };

async function open() {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/#/parent' });
  for (const name of ['window', 'document', 'navigator', 'location', 'history', 'localStorage', 'HTMLElement', 'Element', 'Event', 'MouseEvent']) {
    vi.stubGlobal(name, name === 'window' ? dom.window : (dom.window as any)[name]);
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  localStorage.setItem(key, JSON.stringify(original));
  const baseSet = dom.window.Storage.prototype.setItem;
  let denied = true;
  vi.spyOn(dom.window.Storage.prototype, 'setItem').mockImplementation(function(this: Storage, k: string, v: string) {
    if (k === key && denied) throw new Error('storage write rejected');
    return baseSet.call(this, k, v);
  });
  root = createRoot(document.getElementById('root')!);
  await act(async () => { root!.render(React.createElement(App)); });
  return { allow: () => { denied = false; } };
}

async function clickText(text: string) {
  const b = [...document.querySelectorAll('button')].find(el => el.textContent?.trim() === text);
  expect(b, text).toBeTruthy();
  await act(async () => b!.click());
}
const content = () => document.body.textContent ?? '';
const read = () => JSON.parse(localStorage.getItem(key)!);
async function selectBackup() {
  const input = document.querySelector('input[type=file]') as HTMLInputElement;
  expect(input).toBeTruthy();
  Object.defineProperty(input, 'files', { configurable: true, value: [{ name: 'backup.json', size: 123, text: async () => JSON.stringify(replacement) }] });
  await act(async () => input.dispatchEvent(new dom!.window.Event('change', { bubbles: true })));
}

afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  dom?.window.close();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  root = undefined; dom = undefined;
});

test('匯入遇寫入拒絕不顯示成功，保留舊進度與待匯入備份；恢復可成功', async () => {
  const ctx = await open();
  await selectBackup();
  await clickText('確認匯入');
  expect(read()).toEqual(original);
  expect(content()).not.toContain('已匯入學習進度。');
  expect(content()).toContain('原有紀錄未變更');
  expect(content()).toContain('2 分鐘');
  expect(content()).toContain('已加入兩隻小豬福利社');
  expect(content()).toContain('確認匯入');
  ctx.allow();
  await clickText('確認匯入');
  expect(read()).toEqual(replacement);
  expect(content()).toContain('已匯入學習進度。');
});

test('清除遇寫入拒絕保留舊資料與畫面，恢復後才清除', async () => {
  const ctx = await open();
  await clickText('清除進度');
  await clickText('確定清除');
  expect(read()).toEqual(original);
  expect(content()).toContain('2 分鐘');
  expect(content()).toContain('確定清除');
  expect(content()).toContain('原有紀錄未清除');
  ctx.allow();
  await clickText('確定清除');
  expect(read().quizStars).toEqual({});
  expect(read().supporterConfirmed).toBe(true);
});
