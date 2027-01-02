import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../src/App';
import type { Progress } from '../src/progress/progress';
import { createSession } from '../src/exam-review/review';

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
async function open(seed: Progress | null = original, initiallyDenyReads = false) {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/#/parent', pretendToBeVisual: true });
  for (const name of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent','MutationObserver','requestAnimationFrame','cancelAnimationFrame']) {
    vi.stubGlobal(name, name === 'window' ? dom.window : (dom.window as any)[name]);
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  Object.defineProperty(dom.window,'matchMedia',{value: (query: string)=>({matches:false,media:query,addEventListener:()=>{},removeEventListener:()=>{}})});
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
  expect(content()).toContain('進度未清除');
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
  const same = { ...original, examSession: null };
  const ctx = await open(same);
  await elapsed(60);
  ctx.allow();
  const input = document.querySelector('input[type=file]') as HTMLInputElement;
  expect(input).toBeTruthy();
  Object.defineProperty(input, 'files', { configurable: true, value: [{ name: 'backup.json', size: 123, text: async () => JSON.stringify(same) }] });
  await act(async () => input.dispatchEvent(new dom!.window.Event('change', { bubbles: true })));
  await clickText('確認匯入');
  expect(content()).toContain('已匯入學習進度。');
  expect(read()).toEqual(same);
  // The import must match the original persisted bytes, not merely equivalent data.
  expect(localStorage.getItem(key)).toBe(JSON.stringify(same));
  await elapsed(60);
  expect(read()).toEqual({...same,totalSeconds:180});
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

test('有總複習時暫時拒讀先不覆寫，確認原檔不變後補存待計時間', async () => {
  const examSession = createSession('kangxuan',1,'上','final',{from:0,to:0},
    [{char:'一',lessonId:'k1-00',lesson:0}],42);
  const seed = {...original,examSession};
  const ctx = await open(seed);
  ctx.allow();
  ctx.denyReads(true);
  await elapsed(60);
  expect(content()).toContain('3 分鐘');
  ctx.denyReads(false);
  expect(read()).toEqual(seed);
  await elapsed(60);
  expect(read()).toEqual({...seed,totalSeconds:240});
});

async function storageEvent(k: string | null = key) {
  await act(async () => window.dispatchEvent(new dom!.window.StorageEvent('storage', {
    key: k, storageArea: localStorage,
  })));
}
async function show(visible: boolean, event: 'visibilitychange' | 'pageshow' = 'visibilitychange') {
  Object.defineProperty(document, 'visibilityState', { configurable:true, value: visible ? 'visible' : 'hidden' });
  await act(async () => (event === 'pageshow' ? window : document).dispatchEvent(new dom!.window.Event(event)));
}
test('國小外頁匯入通知即更新家長頁時間，不另寫存檔', async () => {
  const ctx = await open();
  ctx.otherTabImport();
  const write = vi.spyOn(dom!.window.Storage.prototype, 'setItem');
  write.mockClear();
  await storageEvent();
  console.log('外頁匯入時間已更新', content().includes('5 分鐘'), '另寫', write.mock.calls.length);
  expect(content()).toContain('5 分鐘');
  expect(write).not.toHaveBeenCalled();
  expect(read()).toEqual(imported);
});
test('國小外頁清除全儲存區通知即取消舊時間', async () => {
  await open();
  localStorage.clear();
  await storageEvent(null);
  console.log('外頁清除舊時間仍在', content().includes('2 分鐘'), '存檔',localStorage.getItem(key));
  expect(content()).not.toContain('2 分鐘');
  expect(localStorage.getItem(key)).toBeNull();
});
test('國小其他儲存鍵不觸發同步；可見性恢復才更新', async () => {
  const ctx = await open();
  ctx.otherTabImport();
  await storageEvent('chinesewords-settings');
  expect(content()).toContain('2 分鐘');
  await show(false);
  expect(content()).toContain('2 分鐘');
  await show(true);
  expect(content()).toContain('5 分鐘');
});
test('國小暫停後 pageshow 即恢復最新進度', async () => {
  const ctx = await open();
  ctx.otherTabImport();
  await show(true,'pageshow');
  expect(content()).toContain('5 分鐘');
});
test('國小同來源拒寫的待存進度不因同步而丟失', async () => {
  const ctx=await open();
  await elapsed(60);
  await storageEvent();
  expect(content()).toContain('3 分鐘');
  ctx.allow();
  await elapsed(60);
  expect(read()).toEqual({...original,totalSeconds:240});
});
test('國小外頁匯入後同步淘汰舊待存進度，後續拒讀不復活', async () => {
  const ctx=await open();
  await elapsed(60);
  ctx.otherTabImport();
  await storageEvent();
  expect(content()).toContain('5 分鐘');
  ctx.denyReads(true);
  ctx.allow();
  await elapsed(60);
  ctx.denyReads(false);
  expect(read()).toEqual(imported);
  expect(content()).toContain('6 分鐘');
  await elapsed(60);
  expect(read()).toEqual({...imported,totalSeconds:420});
});
test('國小外頁匯入通知但拒讀時不覆寫外頁備份；恢復後同步', async () => {
  const ctx=await open();
  await elapsed(60);
  ctx.otherTabImport();
  ctx.denyReads(true);
  ctx.allow();
  await storageEvent();
  await elapsed(60);
  ctx.denyReads(false);
  expect(read()).toEqual(imported);
  await show(true);
  expect(content()).toContain('5 分鐘');
});
test('國小 sessionStorage 同名事件不影響 localStorage 的畫面', async () => {
  const ctx=await open();
  ctx.otherTabImport();
  await act(async()=>window.dispatchEvent(new dom!.window.StorageEvent('storage',{key,storageArea:dom!.window.sessionStorage})));
  expect(content()).toContain('2 分鐘');
  await storageEvent();
  expect(content()).toContain('5 分鐘');
});
test('國小延遲的舊 storage 事件不覆蓋已匯入的新資料', async () => {
  const ctx=await open();
  ctx.otherTabImport();
  await act(async()=>window.dispatchEvent(new dom!.window.StorageEvent('storage',{key,storageArea:localStorage,newValue:JSON.stringify({...original,totalSeconds:180})})));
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
  expect(content()).toContain('進度未清除');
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
  expect(read()).toEqual({...original,examSession:null});
});
