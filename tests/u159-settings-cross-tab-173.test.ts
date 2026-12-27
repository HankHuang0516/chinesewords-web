import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../src/App';
import { currentSettings, defaultSettings } from '../src/settings/settings';
import { stopSaying } from '../src/speech/say';

vi.mock('../src/speech/say', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/speech/say')>();
  return { ...actual, stopSaying: vi.fn() };
});

vi.mock('../src/data/load', () => ({ loadIndex: async () => ({ grades: [], versions: [] }), loadLesson: async () => { throw new Error('not needed'); } }));
vi.mock('../src/progress/foreground-time', () => ({ trackForegroundTime: () => () => {} }));
vi.mock('../src/art/Art', () => ({ Art: () => null, ArtStars: () => null, ScreenBg: () => null }));
vi.mock('../src/components/ParentFeedback', () => ({ ParentFeedback: () => null }));
let dom: JSDOM | undefined;
let root: Root | undefined;
const key = 'bpmf-settings';
const read = () => JSON.parse(localStorage.getItem(key)!);
const get = (id: string) => document.querySelector<HTMLButtonElement>(`[data-testid="${id}"]`)!;
async function open() {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/#/settings', virtualConsole: new VirtualConsole(), pretendToBeVisual: true });
  for(const name of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent','requestAnimationFrame','cancelAnimationFrame','scrollY']) {
    vi.stubGlobal(name, name==='window'?dom.window:(dom.window as any)[name]);
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  root=createRoot(document.getElementById('root')!);
  await act(async()=>root!.render(React.createElement(App)));
  expect(get('setting-voice')).toBeTruthy();
}
async function click(id:string){await act(async()=>get(id).click());}
async function external(patch: Partial<ReturnType<typeof defaultSettings>>,notify=true){
  const oldValue=localStorage.getItem(key);
  const newValue=JSON.stringify({...defaultSettings(),...patch});
  localStorage.setItem(key,newValue);
  if(notify)await act(async()=>window.dispatchEvent(new dom!.window.StorageEvent('storage',{key,oldValue,newValue,storageArea:localStorage})));
}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.restoreAllMocks();vi.unstubAllGlobals();root=undefined;dom=undefined;});
test('設定頁正常更改兩個互不相關偏好並保存',async()=>{
 await open();await click('setting-voice');await click('setting-hand-left');
 expect(read()).toMatchObject({voice:false,hand:'left'});
 expect(currentSettings()).toMatchObject({voice:false,hand:'left'});
});
// https://github.com/HankHuang0516/qa-playbook/issues/173
test('其他分頁關閉語音（storage事件），本頁改慣用手不得重新打開語音',async()=>{
 await open();await external({voice:false});await click('setting-hand-left');
 console.log('notified external voice off, local hand left',read());
 expect(read()).toMatchObject({voice:false,hand:'left'});
 expect(currentSettings().voice).toBe(false);
});
// https://github.com/HankHuang0516/qa-playbook/issues/173
test('其他分頁降低筆順速度（事件未送達），本頁關注音不得復原筆順速度',async()=>{
 await open();await external({strokeSpeed:'slow'},false);await click('setting-zhuyin');
 console.log('external slow, local zhuyin off',read());
 expect(read()).toMatchObject({strokeSpeed:'slow',zhuyin:false});
 expect(currentSettings().strokeSpeed).toBe('slow');
});

test('storage通知後立刻關閉本頁語音與語音模組，不等下一次操作',async()=>{
 await open();await external({voice:false,strokeSpeed:'slow'});
 console.log('remote voice UI',get('setting-voice').getAttribute('aria-pressed'),currentSettings().voice);
 expect(get('setting-voice').getAttribute('aria-pressed')).toBe('false');
 expect(get('setting-stroke-speed-slow').getAttribute('aria-pressed')).toBe('true');
 expect(currentSettings()).toMatchObject({voice:false,strokeSpeed:'slow'});
});
test('讀取拒絕不覆蓋原設定，畫面提示未保存',async()=>{
 await open();await external({voice:false,strokeSpeed:'slow'},false);
 const storage=dom!.window.Storage.prototype, getItem=storage.getItem;
 let deny=true;
 vi.spyOn(storage,'getItem').mockImplementation(function(this:Storage,k:string){if(deny&&k===key)throw Error('read denied');return getItem.call(this,k)});
 await click('setting-hand-left');deny=false;
 console.log('read denied',read(),document.body.textContent?.includes('原有設定未變更'));
 expect(read()).toMatchObject({voice:false,strokeSpeed:'slow',hand:'right'});
 expect(get('setting-hand-left').getAttribute('aria-pressed')).toBe('false');
 expect(document.body.textContent).toContain('原有設定未變更');
});
test('寫入拒絕不假稱成功，恢復後可正常操作',async()=>{
 await open();await external({voice:false});
 const storage=dom!.window.Storage.prototype, setItem=storage.setItem;let deny=true;
 vi.spyOn(storage,'setItem').mockImplementation(function(this:Storage,k:string,v:string){if(deny&&k===key)throw Error('write denied');return setItem.call(this,k,v)});
 await click('setting-hand-left');deny=false;console.log('write denied',read(),currentSettings().hand);
 expect(read()).toMatchObject({hand:'right',voice:false});
 expect(currentSettings().hand).toBe('right');
 expect(get('setting-hand-left').getAttribute('aria-pressed')).toBe('false');
 expect(document.body.textContent).toContain('原有設定未變更');
 await click('setting-hand-left');
 expect(read()).toMatchObject({hand:'left',voice:false});
});


test('跨分頁關語音立即停止既有語音',async()=>{
  await open();vi.mocked(stopSaying).mockClear();
  await external({voice:false});
  expect(currentSettings().voice).toBe(false);
  expect(stopSaying).toHaveBeenCalledTimes(1);
});
test('本頁關語音會停，重新開啟不無故停聲',async()=>{
  await open();vi.mocked(stopSaying).mockClear();
  await click('setting-voice');expect(currentSettings().voice).toBe(false);
  expect(stopSaying).toHaveBeenCalledTimes(1);
  vi.mocked(stopSaying).mockClear();await click('setting-voice');
  expect(currentSettings().voice).toBe(true);expect(stopSaying).not.toHaveBeenCalled();
});
test('跨分頁改其他設定且語音仍開，不中止播放',async()=>{
  await open();vi.mocked(stopSaying).mockClear();
  await external({voice:true,hand:'left'});
  expect(currentSettings().voice).toBe(true);expect(stopSaying).not.toHaveBeenCalled();
});
test('本頁改慣用手且語音開，不中止播放',async()=>{
  await open();vi.mocked(stopSaying).mockClear();
  await click('setting-hand-left');expect(currentSettings().voice).toBe(true);
  expect(stopSaying).not.toHaveBeenCalled();
});

test('恢復可見時即讀取另一頁已關語音的最新設定，不等遲到 storage 事件',async()=>{
  await open();
  vi.mocked(stopSaying).mockClear();
  Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
  await act(async()=>document.dispatchEvent(new Event('visibilitychange')));
  await external({voice:false,strokeSpeed:'slow'},false);
  Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});
  await act(async()=>document.dispatchEvent(new Event('visibilitychange')));
  expect(currentSettings()).toMatchObject({voice:false,strokeSpeed:'slow'});
  expect(get('setting-voice').getAttribute('aria-pressed')).toBe('false');
  expect(get('setting-stroke-speed-slow').getAttribute('aria-pressed')).toBe('true');
  expect(stopSaying).toHaveBeenCalledTimes(1);
});
test('pageshow 恢復時補同步設定，後到 storage 不重複中止',async()=>{
  await open();
  vi.mocked(stopSaying).mockClear();
  await external({voice:false,hand:'left'},false);
  await act(async()=>window.dispatchEvent(new dom!.window.PageTransitionEvent('pageshow',{persisted:true})));
  expect(currentSettings()).toMatchObject({voice:false,hand:'left'});
  expect(get('setting-voice').getAttribute('aria-pressed')).toBe('false');
  expect(get('setting-hand-left').getAttribute('aria-pressed')).toBe('true');
  expect(stopSaying).toHaveBeenCalledTimes(1);
  await external({voice:false,hand:'left'});
  expect(stopSaying).toHaveBeenCalledTimes(1);
});
test('恢復可見但語音仍開，不中斷播放，也不回寫跨頁偏好',async()=>{
  await open();
  vi.mocked(stopSaying).mockClear();
  await external({voice:true,hand:'left'},false);
  const writes=vi.spyOn(dom!.window.Storage.prototype,'setItem');
  await act(async()=>document.dispatchEvent(new Event('visibilitychange')));
  expect(currentSettings()).toMatchObject({voice:true,hand:'left'});
  expect(get('setting-hand-left').getAttribute('aria-pressed')).toBe('true');
  expect(stopSaying).not.toHaveBeenCalled();
  expect(writes).not.toHaveBeenCalled();
});
