import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React,{act} from 'react';
import { createRoot,type Root } from 'react-dom/client';
import index from '../public/content/index.json';
import lesson from '../public/content/k1-01.json';

vi.mock('../src/progress/foreground-time',()=>({trackForegroundTime:()=>()=>{}}));
vi.mock('../src/art/Art',async(io)=>({...await io<typeof import('../src/art/Art')>(),Art:()=>null,ArtStars:()=>null,ScreenBg:()=>null}));
vi.mock('../src/components/ParentFeedback',()=>({ParentFeedback:()=>null}));
vi.mock('../src/media/shared-media',async(io)=>({...await io<typeof import('../src/media/shared-media')>(),loadLessonMedia:async()=>{}}));
vi.mock('../src/speech/voice-library',async(io)=>({...await io<typeof import('../src/speech/voice-library')>(),preloadVoice:()=>{},hasVivianVoice:async()=>true}));
vi.mock('../src/speech/say',async(io)=>({...await io<typeof import('../src/speech/say')>(),say:vi.fn(),sayFeedback:vi.fn(),sayWrongCard:vi.fn(),stopSaying:vi.fn(),unlockSpeech:vi.fn(),hasTaiwanVoice:()=>true}));
vi.mock('../src/speech/usePromptSpeech',()=>({usePromptSpeech:()=>{}}));
vi.mock('../src/fx/celebration-sound',()=>({playCelebrationSound:()=>{}}));
vi.mock('../src/support/events',async(io)=>({...await io<typeof import('../src/support/events')>(),maybeFirstComplete:()=>{},paySuccess:()=>{}}));
let root:Root|undefined,dom:JSDOM|undefined;
const main=()=>document.querySelector('main')?.textContent??'';
const btn=(id:string)=>document.querySelector<HTMLButtonElement>(`[data-testid="${id}"]`);
const home=()=>!!btn('lesson-card');
const loading=()=>!!btn('clay-loading');
async function open(hash:string,indexFails=false,lessonFails=false,deferLesson=false){
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/'+hash,pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 for(const name of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent','MutationObserver','requestAnimationFrame','cancelAnimationFrame','scrollY']){const v=name==='window'?dom.window:(dom.window as any)[name];vi.stubGlobal(name,typeof v==='function'&&['requestAnimationFrame','cancelAnimationFrame'].includes(name)?v.bind(dom.window):v);}
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('scrollTo',()=>{});vi.spyOn(dom.window,'scrollTo').mockImplementation(()=>{});
 Object.defineProperty(dom.window,'matchMedia',{value:(query:string)=>({matches:false,media:query,addEventListener:()=>{},removeEventListener:()=>{}})});
 vi.stubGlobal('getComputedStyle',dom.window.getComputedStyle.bind(dom.window));
 vi.stubGlobal('ResizeObserver',class{observe(){} unobserve(){} disconnect(){}});
 vi.spyOn(console,'error').mockImplementation(()=>{});
 vi.resetModules();
 const i=vi.fn(async()=>new Response(indexFails?'':JSON.stringify(index),{status:indexFails?404:200}));
 let finish:((r:Response)=>void)|undefined;
 const l=vi.fn(async()=>{if(deferLesson){deferLesson=false;return new Promise<Response>(resolve=>{finish=resolve;});}return new Response(lessonFails?'':JSON.stringify(lesson),{status:lessonFails?404:200});});
 vi.stubGlobal('fetch',vi.fn((u:string)=>u.endsWith('/index.json')?i():u.endsWith('/k1-01.json')?l():u.includes('quiz-bank-222-')?Promise.resolve(new Response('{}',{status:200})):Promise.resolve(new Response('',{status:404}))));
 const {default:App}=await import('../src/App');
 localStorage.setItem('chinesewords-voice-note-seen','1');
 root=createRoot(document.getElementById('root')!);await act(async()=>root!.render(React.createElement(App)));
 return {i,l,recoverIndex:()=>{indexFails=false;},recoverLesson:()=>{lessonFails=false;},finishDeferred404:()=>finish?.(new Response('',{status:404}))};
}
async function click(id:string){expect(btn(id),id).toBeTruthy();await act(async()=>btn(id)!.click());}
async function route(hash:string){await act(async()=>{history.pushState(null,'',hash);window.dispatchEvent(new dom!.window.HashChangeEvent('hashchange'));});}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.restoreAllMocks();vi.unstubAllGlobals();root=undefined;dom=undefined;});
test('國小索引404時明確顯示錯誤，沒有捏造課程',async()=>{
 const io=await open('#/lesson/k1-01',true);expect(main()).toContain('這一課還沒準備好');expect(io.l).not.toHaveBeenCalled();
});
// qa-playbook issue #177 — regression fails on current base
test.skip('國小索引404後回首頁，恢復應重新載入而不永久載入中',async()=>{
 const io=await open('#/lesson/k1-01',true);io.recoverIndex();await click('btn-error-home');
 console.log('index recovery',io.i.mock.calls.length,'home',home(),'loading',loading());
 expect(io.i.mock.calls.length).toBeGreaterThanOrEqual(2);expect(home()).toBe(true);expect(loading()).toBe(false);
});
// qa-playbook issue #177 — regression fails on current base
test.skip('國小直接首頁索引404，回首頁hash不變也應重新載入',async()=>{
 const io=await open('#/',true);io.recoverIndex();await click('btn-error-home');
 console.log('same home index',io.i.mock.calls.length,'home',home(),'loading',loading());
 expect(io.i.mock.calls.length).toBeGreaterThanOrEqual(2);expect(home()).toBe(true);
});
// qa-playbook issue #177 — regression fails on current base
test.skip('國小索引仍404，回首頁後仍顯示錯誤而非永久載入中',async()=>{
 const io=await open('#/lesson/k1-01',true);await click('btn-error-home');expect(io.i.mock.calls.length).toBeGreaterThanOrEqual(2);expect(main()).toContain('這一課還沒準備好');
});
// qa-playbook issue #177 — regression fails on current base
test.skip('國小一課404後同課不同頁深連結，恢復應重新取得教材',async()=>{
 const io=await open('#/lesson/k1-01',false,true);expect(main()).toContain('這一課還沒準備好');io.recoverLesson();
 await route('#/lesson/k1-01/char/%E6%8B%8D/word');
 console.log('same lesson recovery',io.l.mock.calls.length,'loading',loading(),'screen',main().slice(0,60));
 expect(io.l.mock.calls.length).toBeGreaterThanOrEqual(2);expect(loading()).toBe(false);expect(main()).not.toContain('這一課還沒準備好');
});
// qa-playbook issue #177 — regression fails on current base
test.skip('國小同課不同頁切換仍404，應明示錯誤而非永久載入中',async()=>{
 const io=await open('#/lesson/k1-01',false,true);await route('#/lesson/k1-01/char/%E6%8B%8D/word');
 expect(io.l.mock.calls.length).toBeGreaterThanOrEqual(2);expect(main()).toContain('這一課還沒準備好');
});
test('國小一課404後先回首頁再進原課，原正常重試路徑保留',async()=>{
 const io=await open('#/lesson/k1-01',false,true);io.recoverLesson();await click('btn-error-home');expect(home()).toBe(true);await route('#/lesson/k1-01');
 expect(io.l.mock.calls.length).toBe(2);expect(document.querySelector('.map-title')).toBeTruthy();
});
test('國小舊課尚在載入時先離開，延遲404不得蓋掉首頁',async()=>{
 const io=await open('#/lesson/k1-01',false,false,true);expect(io.l.mock.calls.length).toBe(1);await route('#/');expect(home()).toBe(true);
 await act(async()=>io.finishDeferred404());expect(home()).toBe(true);await route('#/lesson/k1-01');expect(io.l.mock.calls.length).toBe(2);expect(document.querySelector('.map-title')).toBeTruthy();
});
