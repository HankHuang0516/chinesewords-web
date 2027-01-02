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
vi.mock('../src/art/Art', () => ({ Art: () => null, ArtStars: () => null, ScreenBg: () => null }));
vi.mock('../src/components/ParentFeedback', () => ({ ParentFeedback: () => null }));

let dom: JSDOM | undefined;
let root: Root | undefined;
const key = 'bpmf-progress';
const original: Progress = { version: 1, chars: {}, quizStars: { 'bpmf-01': [3] }, quizMistakes: [], storyRead: {}, totalSeconds: 120, supporterConfirmed: true };
const imported: Progress = { ...original, quizStars: {'bpmf-02':[1]}, totalSeconds: 300 };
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
async function open(seed: Progress | null = original, initiallyDenyReads = false) {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/#/parent' });
  for (const name of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent']) {
    vi.stubGlobal(name, name === 'window' ? dom.window : (dom.window as any)[name]);
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  if (seed) localStorage.setItem(key, JSON.stringify(seed));
  const baseSet = dom.window.Storage.prototype.setItem;
  let denied = true;
  let denyReads = initiallyDenyReads;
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

test('連續進度寫入拒絕時保留每次前景計時，復原後完整寫回', async () => {
  const ctx = await open();
  await elapsed(60);
  expect(content()).toContain('3 分鐘');
  await elapsed(60);
  expect(content()).toContain('4 分鐘');
  expect(read()).toEqual(original);
  ctx.allow();
  await elapsed(60);
  expect(read()).toEqual({...original,totalSeconds:300});
  expect(content()).toContain('5 分鐘');
});
test('新帳號尚未有存檔時，連續寫入拒絕也保留記憶體進度', async () => {
  const ctx = await open(null);
  await elapsed(60);
  await elapsed(60);
  expect(content()).toContain('2 分鐘');
  expect(localStorage.getItem(key)).toBeNull();
  ctx.allow();
  await elapsed(60);
  expect(read().totalSeconds).toBe(180);
});
test('另一分頁匯入不同備份後，不將待寫入的舊進度覆蓋新備份', async () => {
  const ctx = await open();
  await elapsed(60);
  ctx.otherTabImport();
  ctx.allow();
  await elapsed(60);
  expect(read()).toEqual({...imported,totalSeconds:360});
});
test('另一分頁移除存檔後，不將待寫入舊進度復活', async () => {
  const ctx = await open();
  await elapsed(60);
  localStorage.removeItem(key);
  ctx.allow();
  await elapsed(60);
  expect(read()).toMatchObject({totalSeconds:60,quizStars:{},chars:{}});
  expect(read().supporterConfirmed).toBeUndefined();
});
test('明確清除寫入失敗不能破壞待寫入進度，後續一般寫入可恢復', async () => {
  const ctx = await open();
  await elapsed(60);
  await clickText('清除進度');
  await clickText('確定清除');
  expect(content()).toContain('原有紀錄未清除');
  expect(content()).toContain('3 分鐘');
  expect(read()).toEqual(original);
  ctx.allow();
  await elapsed(60);
  expect(read()).toEqual({...original,totalSeconds:240});
});
test('明確清除成功後，後續計時不能恢復之前待寫入的進度', async () => {
  const ctx = await open();
  await elapsed(60);
  ctx.allow();
  await clickText('清除進度');
  await clickText('確定清除');
  await elapsed(60);
  expect(read().totalSeconds).toBe(60);
  expect(read().quizStars).toEqual({});
});

test('成功匯入與舊存檔相同的備份，也須丟掉先前未寫入進度', async () => {
  const ctx = await open();
  await elapsed(60);
  ctx.allow();
  const input = document.querySelector('input[type=file]') as HTMLInputElement;
  expect(input).toBeTruthy();
  Object.defineProperty(input, 'files', { configurable: true, value: [{ name: 'backup.json', size: 123, text: async () => JSON.stringify(original) }] });
  await act(async () => input.dispatchEvent(new dom!.window.Event('change', { bubbles: true })));
  await clickText('確認匯入');
  expect(content()).toContain('已匯入學習進度。');
  expect(read()).toEqual(original);
  await elapsed(60);
  expect(read()).toEqual({...original,totalSeconds:180});
});


test('拒寫期間臨時讀取失敗，恢復讀寫時仍保留同一來源的累積進度', async () => {
  const ctx = await open();
  await elapsed(60);
  ctx.denyReads(true);
  await elapsed(60);
  expect(content()).toContain('4 分鐘');
  ctx.denyReads(false);
  ctx.allow();
  await elapsed(60);
  expect(read()).toEqual({...original,totalSeconds:300});
});

test('外頁匯入後本頁清除被拒，後續暫時拒讀不覆寫新備份', async () => {
  const ctx = await open();
  await elapsed(60);
  ctx.otherTabImport();
  await clickText('清除進度');
  await clickText('確定清除');
  expect(content()).toMatch(/未清除/);
  expect(read()).toEqual(imported);
  ctx.denyReads(true);
  ctx.allow();
  await elapsed(60);
  ctx.denyReads(false);
  expect(read()).toEqual(imported);
  expect(content()).toContain('6 分鐘');
  await elapsed(60);
  expect(read()).toEqual({...imported,totalSeconds:420});
});

test('外頁清除後本頁匯入被拒，後續暫時拒讀不復活舊進度', async () => {
  const ctx = await open();
  await elapsed(60);
  localStorage.removeItem(key);
  const input = document.querySelector('input[type=file]') as HTMLInputElement;
  expect(input).toBeTruthy();
  Object.defineProperty(input, 'files', { configurable: true, value: [{ name: 'backup.json', size: 123, text: async () => JSON.stringify(imported) }] });
  await act(async () => input.dispatchEvent(new dom!.window.Event('change', { bubbles: true })));
  await clickText('確認匯入');
  expect(content()).toContain('原有紀錄未變更');
  expect(localStorage.getItem(key)).toBeNull();
  ctx.denyReads(true);
  ctx.allow();
  await elapsed(60);
  ctx.denyReads(false);
  expect(localStorage.getItem(key)).toBeNull();
  expect(content()).toContain('1 分鐘');
  await elapsed(60);
  expect(read()).toMatchObject({quizStars:{},chars:{},totalSeconds:120});
  expect(read().supporterConfirmed).toBeUndefined();
});

test('沒有待存進度，外頁匯入後清除被拒也記住剛讀到的最新備份', async () => {
  const ctx = await open();
  ctx.otherTabImport();
  await clickText('清除進度');
  await clickText('確定清除');
  expect(content()).toMatch(/未清除/);
  expect(read()).toEqual(imported);
  ctx.denyReads(true);
  ctx.allow();
  await elapsed(60);
  ctx.denyReads(false);
  expect(read()).toEqual(imported);
  expect(content()).toContain('6 分鐘');
  await elapsed(60);
  expect(read()).toEqual({...imported,totalSeconds:420});
});

test('存檔未變且拒寫清除後再拒讀，仍保留有效待存進度', async () => {
  const ctx = await open();
  await elapsed(60);
  await clickText('清除進度');
  await clickText('確定清除');
  expect(content()).toMatch(/未清除/);
  expect(read()).toEqual(original);
  ctx.allow();
  await elapsed(60);
  expect(read()).toEqual({...original,totalSeconds:240});
  ctx.denyReads(true);
  await elapsed(60);
  ctx.denyReads(false);
  expect(read()).toEqual({...original,totalSeconds:240});
  expect(content()).toContain('5 分鐘');
  await elapsed(60);
  expect(read()).toEqual({...original,totalSeconds:360});
});

// qa-playbook #205: accepting another tab's saved progress updates only the
// on-screen snapshot, without a new write or reviving rejected local changes.
async function storageNotice(changedKey: string | null = key) {
  await act(async () => window.dispatchEvent(new dom!.window.StorageEvent('storage', {
    key: changedKey, storageArea: localStorage,
  })));
}
test('外頁匯入的 storage 通知立即更新畫面，且拒讀時仍沿用新備份', async () => {
  const ctx = await open();
  await elapsed(60);
  expect(content()).toContain('3 分鐘');
  ctx.otherTabImport();
  ctx.allow();
  vi.mocked(dom!.window.Storage.prototype.setItem).mockClear();
  await storageNotice();
  expect(dom!.window.Storage.prototype.setItem).not.toHaveBeenCalled();
  expect(content()).toContain('5 分鐘');
  expect(read()).toEqual(imported);
  ctx.allow();
  ctx.denyReads(true);
  await elapsed(60);
  ctx.denyReads(false);
  expect(read()).toEqual(imported);
  expect(content()).toContain('6 分鐘');
  await elapsed(60);
  expect(read()).toEqual({...imported,totalSeconds:420});
});
test('外頁清空 localStorage 的通知立即清除記憶體進度，拒讀也不復活', async () => {
  const ctx = await open();
  await elapsed(60);
  localStorage.removeItem(key);
  await storageNotice(null);
  expect(content()).toContain('0 分鐘');
  expect(localStorage.getItem(key)).toBeNull();
  ctx.allow();
  ctx.denyReads(true);
  await elapsed(60);
  ctx.denyReads(false);
  expect(localStorage.getItem(key)).toBeNull();
  expect(content()).toContain('1 分鐘');
  await elapsed(60);
  expect(read()).toMatchObject({chars:{},quizStars:{},totalSeconds:120});
});
test('進度通知時若原存檔未變或讀取拒絕，保留待存學習時間', async () => {
  const ctx = await open();
  await elapsed(60);
  await storageNotice();
  expect(content()).toContain('3 分鐘');
  ctx.denyReads(true);
  await storageNotice();
  expect(content()).toContain('3 分鐘');
  ctx.denyReads(false);
  ctx.allow();
  await elapsed(60);
  expect(read()).toEqual({...original,totalSeconds:240});
});
test('外頁備份變動但暫時未收到事件：恢復前景才更新、不寫存檔', async () => {
  const ctx = await open();
  ctx.otherTabImport();
  await storageNotice('qa-unrelated');
  expect(content()).toContain('2 分鐘');
  Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
  await act(async()=>document.dispatchEvent(new dom!.window.Event('visibilitychange')));
  expect(content()).toContain('2 分鐘');
  Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});
  await act(async()=>document.dispatchEvent(new dom!.window.Event('visibilitychange')));
  expect(content()).toContain('5 分鐘');
  expect(read()).toEqual(imported);
});
test('從上一頁快取恢復 pageshow：未收到事件也讀最新進度', async () => {
  const ctx = await open();
  ctx.otherTabImport();
  Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});
  await act(async()=>window.dispatchEvent(new dom!.window.Event('pageshow')));
  expect(content()).toContain('5 分鐘');
  expect(read()).toEqual(imported);
});

// A successful setItem does not establish that the preceding read succeeded.
// While another tab's update is unseen, writing an older snapshot is unsafe.
test('外頁匯入尚未通知，本頁拒讀但可寫，不得覆寫現有新備份', async () => {
  const ctx = await open();
  ctx.otherTabImport();
  ctx.allow();
  ctx.denyReads(true);
  await elapsed(60);
  ctx.denyReads(false);
  expect(read()).toEqual(imported);
  await elapsed(60);
  expect(read()).toEqual({...imported,totalSeconds:360});
});
test('外頁清除尚未通知，本頁拒讀但可寫，不得復活舊星數', async () => {
  const ctx = await open();
  localStorage.removeItem(key);
  ctx.allow();
  ctx.denyReads(true);
  await elapsed(60);
  ctx.denyReads(false);
  expect(localStorage.getItem(key)).toBeNull();
  await elapsed(60);
  expect(read()).toMatchObject({quizStars:{},totalSeconds:60});
});
test('原存檔仍相同，拒讀但可寫時留在記憶體，讀取恢復後完整入帳', async () => {
  const ctx = await open();
  ctx.allow();
  ctx.denyReads(true);
  await elapsed(60);
  expect(content()).toContain('3 分鐘');
  ctx.denyReads(false);
  expect(read()).toEqual(original);
  await elapsed(60);
  expect(read()).toEqual({...original,totalSeconds:240});
});
test('先有待寫入進度，外頁匯入後拒讀而恢復寫入仍不得復活舊快照', async () => {
  const ctx = await open();
  await elapsed(60);
  ctx.otherTabImport();
  ctx.allow();
  ctx.denyReads(true);
  await elapsed(60);
  ctx.denyReads(false);
  expect(read()).toEqual(imported);
  await elapsed(60);
  expect(read()).toEqual({...imported,totalSeconds:360});
});

test('第一次載入即拒讀而可寫，不能把未知的既有存檔覆成空記憶體', async () => {
  const ctx = await open(original,true);
  ctx.allow();
  await elapsed(60);
  ctx.denyReads(false);
  expect(read()).toEqual(original);
  await elapsed(60);
  expect(read()).toEqual({...original,totalSeconds:180});
});
test('拒讀但可寫時明確清除，不能回報清除成功；確認資料後才可清除', async () => {
  const ctx = await open();
  ctx.otherTabImport();
  ctx.allow();
  ctx.denyReads(true);
  await clickText('清除進度');
  await clickText('確定清除');
  expect(content()).toContain('原有紀錄未清除');
  ctx.denyReads(false);
  expect(read()).toEqual(imported);
  await clickText('確定清除');
  expect(read()).toMatchObject({quizStars:{},totalSeconds:0,supporterConfirmed:true});
});
test('拒讀但可寫時明確匯入，不能回報匯入成功；恢復後原確認仍可使用', async () => {
  const ctx = await open();
  ctx.otherTabImport();
  ctx.allow();
  ctx.denyReads(true);
  const input = document.querySelector('input[type=file]') as HTMLInputElement;
  Object.defineProperty(input,'files',{configurable:true,value:[{name:'backup.json',size:123,text:async()=>JSON.stringify(original)}]});
  await act(async()=>input.dispatchEvent(new dom!.window.Event('change',{bubbles:true})));
  await clickText('確認匯入');
  expect(content()).toContain('原有紀錄未變更');
  ctx.denyReads(false);
  expect(read()).toEqual(imported);
  await clickText('確認匯入');
  expect(read()).toEqual(original);
});
