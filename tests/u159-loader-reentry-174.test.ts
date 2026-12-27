import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';

vi.mock('../src/progress/foreground-time', () => ({ trackForegroundTime: () => () => {} }));
vi.mock('../src/art/Art', () => ({ Art: () => null, ArtStars: () => null, ScreenBg: () => null, lessonArtId: () => 'fixture' }));
vi.mock('../src/components/ParentFeedback', () => ({ ParentFeedback: () => null }));
vi.mock('../src/speech/say', () => ({ say: vi.fn(), preparePromptSpeech: vi.fn().mockResolvedValue(undefined), stopSaying: vi.fn(), unlockSpeech: vi.fn(), sayCompanionLine: vi.fn(), sayFeedback: vi.fn() }));
vi.mock('../src/support/events', () => ({ maybeFirstComplete: vi.fn(), paySuccess: vi.fn() }));
let dom: JSDOM | undefined;
let root: Root | undefined;
const index = JSON.parse(readFileSync(new URL('../public/content/index.json', import.meta.url), 'utf8'));
const lesson = JSON.parse(readFileSync(new URL('../public/content/bpmf-01.json', import.meta.url), 'utf8'));
const main = () => document.querySelector('main')?.textContent ?? '';
const btn = (id:string) => document.querySelector<HTMLButtonElement>(`[data-testid="${id}"]`);
async function open(hash:string,indexFails=false,lessonFails=false, deferLesson=false, wrongLessonResponse?: { value: unknown }, wrongIndexResponse?: { value: unknown }, unlockQuiz = false) {
 dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/'+hash, virtualConsole: new VirtualConsole(), pretendToBeVisual: true });
 for (const k of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent','requestAnimationFrame','cancelAnimationFrame','scrollY']) vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
 if (unlockQuiz) {
   const learned = Object.fromEntries(lesson.groups[0].map((c: string) => [c, { learnedAt: '2026-01-01', writeCount: 1, mistakes: 0, lastPracticedAt: '2026-01-01' }]));
   localStorage.setItem('bpmf-progress', JSON.stringify({version:1, chars:{'bpmf-01':learned}, quizStars:{}, quizMistakes:[], storyRead:{}, totalSeconds:0}));
 }
 vi.spyOn(console,'error').mockImplementation(()=>{});
 vi.resetModules();
 const i=vi.fn(async()=> { if (wrongIndexResponse) { const value=wrongIndexResponse.value; wrongIndexResponse=undefined; return new Response(JSON.stringify(value),{status:200}); } return new Response(indexFails?'':JSON.stringify(index),{status:indexFails?404:200}); });
 let finish: ((r: Response) => void) | undefined;
 const l=vi.fn(async()=> { if (wrongLessonResponse) { const v=wrongLessonResponse.value; wrongLessonResponse=undefined; return new Response(JSON.stringify(v),{status:200}); } if (deferLesson) { deferLesson=false; return new Promise<Response>(resolve => {finish=resolve;}); } return new Response(lessonFails?'':JSON.stringify(lesson),{status:lessonFails?404:200}); });
 vi.stubGlobal('fetch',vi.fn((u:string)=>u.endsWith('/index.json')?i():u.endsWith('/bpmf-01.json')?l():Promise.reject(new Error('unexpected fixture URL '+u))));
 const {default:App}=await import('../src/App');
 root=createRoot(document.getElementById('root')!);
 await act(async()=>root!.render(React.createElement(App)));
 return { i,l, recoverIndex:()=>{indexFails=false;},recoverLesson:()=>{lessonFails=false;}, finishDeferred404:()=>finish?.(new Response('',{status:404})) };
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
test('index 404 後點回首頁，教材已恢復應能重新載入，不永久轉圈',async()=>{
 const io=await open('#/lesson/bpmf-01',true);
 expect(main()).toContain('這一課還沒準備好');
 io.recoverIndex();
 await click('btn-error-home');
 console.log('index requests',io.i.mock.calls.length,'screen',main().slice(0,100));
 expect(io.i.mock.calls.length).toBeGreaterThanOrEqual(2);
 expect(btn('lesson-card')).toBeTruthy();
});
// https://github.com/HankHuang0516/qa-playbook/issues/174
test('課程404後同課深連結切換，教材恢復應重新載入',async()=>{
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
test('直接首頁索引404後回首頁，即使hash不變也能重新載入',async()=>{
 const io=await open('#/',true);
 expect(main()).toContain('這一課還沒準備好');
 io.recoverIndex();
 await click('btn-error-home');
 console.log('same-home requests',io.i.mock.calls.length,'screen',main().slice(0,100));
 expect(io.i.mock.calls.length).toBeGreaterThanOrEqual(2);
 expect(btn('lesson-card')).toBeTruthy();
});
// https://github.com/HankHuang0516/qa-playbook/issues/174
test('索引仍404時回首頁，仍顯示教材錯誤而非永久等待',async()=>{
 const io=await open('#/lesson/bpmf-01',true);
 await click('btn-error-home');
 expect(io.i.mock.calls.length).toBeGreaterThanOrEqual(2);
 expect(main()).toContain('這一課還沒準備好');
});
// https://github.com/HankHuang0516/qa-playbook/issues/174
test('同課換頁後教材仍404，仍顯示教材錯誤而非永久等待',async()=>{
 const io=await open('#/lesson/bpmf-01',false,true);
 await route('#/lesson/bpmf-01/char/%E3%84%85/image');
 expect(io.l.mock.calls.length).toBeGreaterThanOrEqual(2);
 expect(main()).toContain('這一課還沒準備好');
});



test('離開載入中的舊課後才收到404，不得蓋掉首頁；再次進課恢復',async()=>{
 const io=await open('#/lesson/bpmf-01',false,false,true);
 expect(io.l.mock.calls.length).toBe(1);
 await route('#/');
 expect(btn('lesson-card')).toBeTruthy();
 await act(async()=>io.finishDeferred404());
 console.log('late lesson 404 after leaving',main().slice(0,100));
 expect(btn('lesson-card')).toBeTruthy();
 await click('lesson-card');
 expect(io.l.mock.calls.length).toBe(2);
 expect(btn('station')).toBeTruthy();
});


test.each([
 ['另一課', JSON.parse(readFileSync(new URL('../public/content/bpmf-02.json', import.meta.url), 'utf8'))],
 ['null', null],
])('教材200卻回傳%s，顯示錯誤且返回後可重新進課', async (_name, value) => {
 const io=await open('#/lesson/bpmf-01',false,false,false,{value});
 console.log('wrong response screen',main().slice(0,100),'requests',io.l.mock.calls.length);
 expect(main()).toContain('這一課還沒準備好');
 await click('btn-error-home');
 await click('lesson-card');
 expect(io.l.mock.calls.length).toBe(2);
 expect(btn('station')).toBeTruthy();
});

test('索引HTTP200回傳null，顯示錯誤且回首頁重新載入',async()=>{
 const io=await open('#/',false,false,false,undefined,{value:null});
 console.log('null index screen',main().slice(0,100),'requests',io.i.mock.calls.length);
 expect(main()).toContain('這一課還沒準備好');
 await click('btn-error-home');
 expect(io.i.mock.calls.length).toBe(2);
 expect(btn('lesson-card')).toBeTruthy();
});

test('正確id但缺groups的教材顯示錯誤且返回後重新進課', async () => {
 const broken = { ...lesson };
 delete broken.groups;
 const io=await open('#/lesson/bpmf-01',false,false,false,{value:broken});
 expect(main()).toContain('這一課還沒準備好');
 await click('btn-error-home');
 await click('lesson-card');
 expect(io.l.mock.calls.length).toBe(2);
 expect(btn('station')).toBeTruthy();
});

test.each([
 ['缺items', (d:any)=>{delete d.quizzes[0].items;}],
 ['缺ruby', (d:any)=>{delete d.quizzes[0].items[0].ruby;}],
 ['沒有正解選項', (d:any)=>{d.quizzes[0].items[0].options=d.quizzes[0].items[0].options.filter((c:string)=>c!==d.quizzes[0].items[0].answer);}],
])('小測驗教材回傳%s時，顯示教材錯誤，重進可正常作答', async (_name, damage)=>{
 const broken=structuredClone(lesson); damage(broken);
 const io=await open('#/lesson/bpmf-01/quiz/0',false,false,false,{value:broken},undefined,true);
 expect(main()).toContain('這一課還沒準備好');
 await click('btn-error-home');
 await route('#/lesson/bpmf-01/quiz/0');
 expect(io.l.mock.calls.length).toBe(2);
 expect(btn('quiz-progress')).toBeTruthy();
 expect(document.querySelector('[data-testid="tile"][data-char="ㄅ"]')).not.toBeNull();
});

test.each(['words','sentences'])('圖像記憶的生字卡缺%s，顯示教材錯誤且重進後可繼續', async (field) => {
 const broken=structuredClone(lesson);
 delete broken.chars[0][field];
 const io=await open('#/lesson/bpmf-01/char/%E3%84%85/image',false,false,false,{value:broken});
 expect(main()).toContain('這一課還沒準備好');
 await click('btn-error-home');
 await route('#/lesson/bpmf-01/char/%E3%84%85/image');
 expect(io.l.mock.calls.length).toBe(2);
 expect(btn('image-memory')).toBeTruthy();
 expect(btn('btn-next')).toBeTruthy();
});
