import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../src/App';
import type { Progress } from '../src/progress/progress';

let tick: ((seconds: number) => void) | undefined;
vi.mock('../src/data/load', () => ({
  loadIndex: async () => ({ grades: [], versions: [] }),
  loadLesson: async () => { throw new Error('not needed'); },
}));
vi.mock('../src/progress/foreground-time', () => ({
  trackForegroundTime: (onTick: (seconds: number) => void) => { tick = onTick; return () => { tick = undefined; }; },
}));
vi.mock('../src/art/Art', async (importOriginal) => ({ ...await importOriginal<typeof import('../src/art/Art')>(), Art: () => null, ArtStars: () => null, ScreenBg: () => null }));
vi.mock('../src/components/ParentFeedback', () => ({ ParentFeedback: () => null }));
vi.mock('../src/speech/say', async (importOriginal) => ({ ...await importOriginal<typeof import('../src/speech/say')>(), preloadVoice: () => {} }));

let dom: JSDOM | undefined;
let root: Root | undefined;
const key = 'chinesewords-progress';
const original: Progress = { version: 1, chars: {}, dictation: {}, quizStars: { 'k1-01': [3] }, quizMistakes: [], storyRead: {}, totalSeconds: 120, guidesSeen: {}, supporterConfirmed: true };
const imported: Progress = { ...original, quizStars: {'k1-02':[1]}, totalSeconds: 300 };
const read = () => JSON.parse(localStorage.getItem(key)!);
const content = () => document.body.textContent ?? '';
async function elapsed(seconds: number) {
  expect(tick).toBeTypeOf('function');
  await act(async () => { tick!(seconds); });
}
async function clickText(text: string) {
  const b = [...document.querySelectorAll('button')].find(el => el.textContent?.trim() === text);
  expect(b, text).toBeTruthy();
  await act(async () => b!.click());
}
async function open(seed: Progress | null = original) {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/#/parent', pretendToBeVisual: true });
  for (const name of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent','MutationObserver','requestAnimationFrame','cancelAnimationFrame']) {
    vi.stubGlobal(name, name === 'window' ? dom.window : (dom.window as any)[name]);
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  Object.defineProperty(dom.window,'matchMedia',{value: (query: string)=>({matches:false,media:query,addEventListener:()=>{},removeEventListener:()=>{}})});
  if (seed) localStorage.setItem(key, JSON.stringify(seed));
  const baseSet = dom.window.Storage.prototype.setItem;
  let denied = true;
  let denyReads = false;
  const baseGet = dom.window.Storage.prototype.getItem;
  vi.spyOn(dom.window.Storage.prototype, 'getItem').mockImplementation(function(this: Storage, k: string) {
    if (k === key && denyReads) throw new Error('storage read rejected');
    return baseGet.call(this, k);
  });
  vi.spyOn(dom.window.Storage.prototype, 'setItem').mockImplementation(function(this: Storage, k: string, v: string) {
    if (k === key && denied) throw new Error('storage write rejected');
    return baseSet.call(this, k, v);
  });
  root = createRoot(document.getElementById('root')!);
  await act(async () => { root!.render(React.createElement(App)); });
  return {
    allow: () => { denied = false; },
    denyReads: (value: boolean) => { denyReads = value; },
    otherTabImport: () => baseSet.call(localStorage,key,JSON.stringify(imported)),
  };
}
afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  dom?.window.close();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  root = undefined; dom = undefined; tick = undefined;
});


async function exportBackup(): Promise<Progress> {
  let blob: Blob | undefined;
  vi.spyOn(URL, 'createObjectURL').mockImplementation((value) => {
    if (!(value instanceof Blob)) throw new Error('backup must be a Blob');
    blob = value;
    return 'blob:backup';
  });
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  const download = vi.spyOn(dom!.window.HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  download.mockClear();
  const writes = vi.mocked(dom!.window.Storage.prototype.setItem);
  const writesBeforeExport = writes.mock.calls.length;
  await clickText('匯出進度');
  expect(writes).toHaveBeenCalledTimes(writesBeforeExport);
  expect(download).toHaveBeenCalledTimes(1);
  expect(blob).toBeDefined();
  return JSON.parse(await blob!.text());
}

test('拒寫時匯出的備份包含已累積、尚未存回的進度', async () => {
  await open();
  await elapsed(60);
  await elapsed(60);
  expect(content()).toContain('4 分鐘');
  expect(read()).toEqual(original);
  expect(await exportBackup()).toEqual({...original,totalSeconds:240,backupApp:'chinesewords'});
  expect(read()).toEqual(original); // 匯出唯讀，不強迫覆寫。
});
test('新使用者第一次寫入被拒仍可備份當前進度', async () => {
  await open(null);
  await elapsed(60);
  await elapsed(60);
  expect(localStorage.getItem(key)).toBeNull();
  expect((await exportBackup()).totalSeconds).toBe(120);
  expect(localStorage.getItem(key)).toBeNull();
});
test('待存期間另一分頁匯入新備份，匯出以該備份為準', async () => {
  const ctx = await open();
  await elapsed(60);
  ctx.otherTabImport();
  expect(await exportBackup()).toEqual({...imported, backupApp:'chinesewords'});
  expect(read()).toEqual(imported);
});
test('待存期間另一分頁移除 key，匯出不能復活舊星數與時間', async () => {
  await open();
  await elapsed(60);
  localStorage.removeItem(key);
  expect(await exportBackup()).toMatchObject({quizStars:{},chars:{},totalSeconds:0});
  expect(localStorage.getItem(key)).toBeNull();
});
test('待存期間讀取暫時被拒，仍可匯出記憶體中的進度', async () => {
  const ctx = await open();
  await elapsed(60);
  ctx.denyReads(true);
  expect(await exportBackup()).toEqual({...original,totalSeconds:180,backupApp:'chinesewords'});
});
test('恢復寫入後匯出確實最新且不重複累計', async () => {
  const ctx = await open();
  await elapsed(60);
  ctx.allow();
  await elapsed(60);
  expect(await exportBackup()).toEqual({...original,totalSeconds:240,backupApp:'chinesewords'});
  expect(read()).toEqual({...original,totalSeconds:240});
});
test('匯出已看見別頁匯入後，暫時拒讀不能復活先前待存進度', async () => {
  const ctx = await open();
  await elapsed(60);
  ctx.otherTabImport();
  expect(await exportBackup()).toEqual({...imported, backupApp:'chinesewords'});
  ctx.denyReads(true);
  expect(await exportBackup()).toEqual({...imported, backupApp:'chinesewords'});
  ctx.allow();
  await elapsed(60);
  ctx.denyReads(false);
  expect(read()).toEqual(imported);
  expect(await exportBackup()).toEqual({...imported,totalSeconds:360,backupApp:'chinesewords'});
  await elapsed(60);
  expect(read()).toEqual({...imported,totalSeconds:420});
});

test('匯出已看見別頁清除後，拒讀時不能重新存回舊星星', async () => {
  const ctx = await open();
  await elapsed(60);
  localStorage.removeItem(key);
  expect(await exportBackup()).toMatchObject({quizStars:{},totalSeconds:0});
  ctx.denyReads(true);
  ctx.allow();
  await elapsed(60);
  ctx.denyReads(false);
  expect(localStorage.getItem(key)).toBeNull();
  expect(await exportBackup()).toMatchObject({quizStars:{},totalSeconds:60});
  await elapsed(60);
  expect(read()).toMatchObject({quizStars:{},totalSeconds:120});
});

test('沒有待存進度，匯出看見別頁新備份後拒讀仍用已知最新版本', async () => {
  const ctx = await open();
  ctx.otherTabImport();
  expect(await exportBackup()).toEqual({...imported, backupApp:'chinesewords'});
  ctx.denyReads(true);
  expect(await exportBackup()).toEqual({...imported, backupApp:'chinesewords'});
});

test('匯出未改變的存檔時保留有效待存，下一次學習繼續累積', async () => {
  const ctx = await open();
  await elapsed(60);
  expect(await exportBackup()).toEqual({...original,totalSeconds:180,backupApp:'chinesewords'});
  ctx.allow();
  await elapsed(60);
  expect(read()).toEqual({...original,totalSeconds:240});
});
