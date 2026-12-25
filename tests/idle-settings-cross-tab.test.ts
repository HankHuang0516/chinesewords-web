import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../src/App';
import { currentSettings, defaultSettings } from '../src/settings/settings';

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
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.unstubAllGlobals();root=undefined;dom=undefined;});
test('設定頁正常更改兩個互不相關偏好並保存',async()=>{
 await open();await click('setting-voice');await click('setting-hand-left');
 expect(read()).toMatchObject({voice:false,hand:'left'});
 expect(currentSettings()).toMatchObject({voice:false,hand:'left'});
});
// https://github.com/HankHuang0516/qa-playbook/issues/173
test.skip('其他分頁關閉語音（storage事件），本頁改慣用手不得重新打開語音',async()=>{
 await open();await external({voice:false});await click('setting-hand-left');
 console.log('notified external voice off, local hand left',read());
 expect(read()).toMatchObject({voice:false,hand:'left'});
 expect(currentSettings().voice).toBe(false);
});
// https://github.com/HankHuang0516/qa-playbook/issues/173
test.skip('其他分頁降低筆順速度（事件未送達），本頁關注音不得復原筆順速度',async()=>{
 await open();await external({strokeSpeed:'slow'},false);await click('setting-zhuyin');
 console.log('external slow, local zhuyin off',read());
 expect(read()).toMatchObject({strokeSpeed:'slow',zhuyin:false});
 expect(currentSettings().strokeSpeed).toBe('slow');
});
