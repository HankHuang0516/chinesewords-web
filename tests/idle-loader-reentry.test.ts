import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';

vi.mock('../src/progress/foreground-time', () => ({ trackForegroundTime: () => () => {} }));
vi.mock('../src/art/Art', () => ({ Art: () => null, ArtStars: () => null, ScreenBg: () => null, lessonArtId: () => 'fixture' }));
vi.mock('../src/components/ParentFeedback', () => ({ ParentFeedback: () => null }));
vi.mock('../src/speech/say', () => ({ say: vi.fn(), stopSaying: vi.fn(), unlockSpeech: vi.fn(), sayCompanionLine: vi.fn(), sayFeedback: vi.fn() }));
vi.mock('../src/support/events', () => ({ maybeFirstComplete: vi.fn(), paySuccess: vi.fn() }));
let dom: JSDOM | undefined;
let root: Root | undefined;
const index = JSON.parse(readFileSync(new URL('../public/content/index.json', import.meta.url), 'utf8'));
const lesson = JSON.parse(readFileSync(new URL('../public/content/bpmf-01.json', import.meta.url), 'utf8'));
const main = () => document.querySelector('main')?.textContent ?? '';
const btn = (id:string) => document.querySelector<HTMLButtonElement>(`[data-testid="${id}"]`);
async function open(hash:string,indexFails=false,lessonFails=false) {
 dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/'+hash, virtualConsole: new VirtualConsole(), pretendToBeVisual: true });
 for (const k of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent','requestAnimationFrame','cancelAnimationFrame','scrollY']) vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
 vi.spyOn(console,'error').mockImplementation(()=>{});
 vi.resetModules();
 const i=vi.fn(async()=> new Response(indexFails?'':JSON.stringify(index),{status:indexFails?404:200}));
 const l=vi.fn(async()=> new Response(lessonFails?'':JSON.stringify(lesson),{status:lessonFails?404:200}));
 vi.stubGlobal('fetch',vi.fn((u:string)=>u.endsWith('/index.json')?i():u.endsWith('/bpmf-01.json')?l():Promise.reject(new Error('unexpected fixture URL '+u))));
 const {default:App}=await import('../src/App');
 root=createRoot(document.getElementById('root')!);
 await act(async()=>root!.render(React.createElement(App)));
 return { i,l, recoverIndex:()=>{indexFails=false;},recoverLesson:()=>{lessonFails=false;} };
}
async function click(id:string){const b=btn(id);expect(b).toBeTruthy();await act(async()=>b!.click());}
async function route(hash:string){await act(async()=>{history.pushState(null,'',hash);window.dispatchEvent(new dom!.window.HashChangeEvent('hashchange'));});}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.restoreAllMocks();vi.unstubAllGlobals();root=undefined;dom=undefined;});

test('index 404 正常顯示教材錯誤，不顯示虛假的課程',async()=>{
 const io=await open('#/lesson/bpmf-01',true);
 expect(main()).toContain('這一課還沒準備好');
 expect(io.l).not.toHaveBeenCalled();
});
// https://github.com/HankHuang0516/qa-playbook/issues/174
test.skip('index 404 後點回首頁，教材已恢復應能重新載入，不永久轉圈',async()=>{
 const io=await open('#/lesson/bpmf-01',true);
 expect(main()).toContain('這一課還沒準備好');
 io.recoverIndex();
 await click('btn-error-home');
 console.log('index requests',io.i.mock.calls.length,'screen',main().slice(0,100));
 expect(io.i.mock.calls.length).toBeGreaterThanOrEqual(2);
 expect(btn('lesson-card')).toBeTruthy();
});
// https://github.com/HankHuang0516/qa-playbook/issues/174
test.skip('課程404後同課深連結切換，教材恢復應重新載入',async()=>{
 const io=await open('#/lesson/bpmf-01',false,true);
 expect(main()).toContain('這一課還沒準備好');
 io.recoverLesson();
 await route('#/lesson/bpmf-01/char/%E3%84%85/image');
 console.log('lesson requests',io.l.mock.calls.length,'screen',main().slice(0,100));
 expect(io.l.mock.calls.length).toBeGreaterThanOrEqual(2);
 expect(btn('image-memory')).toBeTruthy();
});
test('單課404後回首頁再選同課，仍可重試',async()=>{
 const io=await open('#/lesson/bpmf-01',false,true);
 expect(main()).toContain('這一課還沒準備好');
 io.recoverLesson();
 await click('btn-error-home');
 expect(btn('lesson-card')).toBeTruthy();
 await click('lesson-card');
 expect(io.l.mock.calls.length).toBeGreaterThanOrEqual(2);
 expect(btn('station')).toBeTruthy();
});

// https://github.com/HankHuang0516/qa-playbook/issues/174
test.skip('直接首頁索引404後回首頁，即使hash不變也能重新載入',async()=>{
 const io=await open('#/',true);
 expect(main()).toContain('這一課還沒準備好');
 io.recoverIndex();
 await click('btn-error-home');
 console.log('same-home requests',io.i.mock.calls.length,'screen',main().slice(0,100));
 expect(io.i.mock.calls.length).toBeGreaterThanOrEqual(2);
 expect(btn('lesson-card')).toBeTruthy();
});
// https://github.com/HankHuang0516/qa-playbook/issues/174
test.skip('索引仍404時回首頁，仍顯示教材錯誤而非永久等待',async()=>{
 const io=await open('#/lesson/bpmf-01',true);
 await click('btn-error-home');
 expect(io.i.mock.calls.length).toBeGreaterThanOrEqual(2);
 expect(main()).toContain('這一課還沒準備好');
});
// https://github.com/HankHuang0516/qa-playbook/issues/174
test.skip('同課換頁後教材仍404，仍顯示教材錯誤而非永久等待',async()=>{
 const io=await open('#/lesson/bpmf-01',false,true);
 await route('#/lesson/bpmf-01/char/%E3%84%85/image');
 expect(io.l.mock.calls.length).toBeGreaterThanOrEqual(2);
 expect(main()).toContain('這一課還沒準備好');
});

