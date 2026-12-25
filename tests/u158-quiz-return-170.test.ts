import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React,{act} from 'react';
import { createRoot,type Root } from 'react-dom/client';
import App from '../src/App';
import quizFixture from '../public/content/k1-01.json';
import bankFixture from '../public/content/hanlin-g4-b-l01.json';
import { emptyProgress,markLearned } from '../src/progress/progress';
import { questionSequence } from '../src/data/question-sequence';
import type { Lesson } from '../src/data/types';

vi.mock('../src/data/load',async()=>{const {default:index}=await import('../public/content/index.json');const {default:quiz}=await import('../public/content/k1-01.json');const {default:bank}=await import('../public/content/hanlin-g4-b-l01.json');return {loadIndex:async()=>index,loadLesson:async(id:string)=>id===quiz.id?quiz:id===bank.id?bank:Promise.reject(new Error('not fixture'))};});
vi.mock('../src/progress/foreground-time',()=>({trackForegroundTime:()=>()=>{}}));
vi.mock('../src/art/Art',async(io)=>({...await io<typeof import('../src/art/Art')>(),Art:()=>null,ArtStars:()=>null,ScreenBg:()=>null}));
vi.mock('../src/components/ParentFeedback',()=>({ParentFeedback:()=>null}));
vi.mock('../src/speech/voice-library',async(io)=>({...await io<typeof import('../src/speech/voice-library')>(),preloadVoice:()=>{}}));
vi.mock('../src/speech/say',async(io)=>({...await io<typeof import('../src/speech/say')>(),say:vi.fn(),sayFeedback:vi.fn(),sayWrongCard:vi.fn(),stopSaying:vi.fn(),unlockSpeech:vi.fn(),hasTaiwanVoice:()=>true}));
vi.mock('../src/speech/usePromptSpeech',()=>({usePromptSpeech:()=>{}}));
vi.mock('../src/fx/celebration-sound',()=>({playCelebrationSound:()=>{}}));
vi.mock('../src/fx/celebrate',async(io)=>({...await io<typeof import('../src/fx/celebrate')>(),celebrate:()=>{}}));
vi.mock('../src/support/events',async(io)=>({...await io<typeof import('../src/support/events')>(),maybeFirstComplete:()=>{},paySuccess:()=>{}}));
let root:Root|undefined,dom:JSDOM|undefined;
const el=(id:string)=>document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
const must=(id:string)=>{const e=el(id);expect(e,id).not.toBeNull();return e!};
async function click(n:HTMLElement){await act(async()=>n.click());}
async function waitUntil(condition:()=>boolean){for(let i=0;i<30;i++){if(condition())return;await act(async()=>{await new Promise(r=>setTimeout(r,15));});}expect(condition()).toBe(true);}
async function open(lesson:Lesson,bank:boolean){
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/#/lesson/'+lesson.id,pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 for(const name of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent','MutationObserver','requestAnimationFrame','cancelAnimationFrame','scrollY']){const v=name==='window'?dom.window:(dom.window as any)[name];vi.stubGlobal(name,typeof v==='function'&&['requestAnimationFrame','cancelAnimationFrame'].includes(name)?v.bind(dom.window):v);}
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('scrollTo',()=>{});vi.spyOn(dom.window,'scrollTo').mockImplementation(()=>{});
 Object.defineProperty(dom.window,'matchMedia',{value:(query:string)=>({matches:false,media:query,addEventListener:()=>{},removeEventListener:()=>{}})});
 vi.stubGlobal('getComputedStyle',dom.window.getComputedStyle.bind(dom.window));
 vi.stubGlobal('ResizeObserver',class{observe(){} unobserve(){} disconnect(){}});
 let p=emptyProgress();for(const c of lesson.chars)p=markLearned(p,lesson.id,c.char);
 if(bank)p.quizStars[lesson.id]=lesson.quizzes.map(()=>1);
 localStorage.setItem('chinesewords-progress',JSON.stringify(p));localStorage.setItem('chinesewords-voice-note-seen','1');
 root=createRoot(document.getElementById('root')!);await act(async()=>root!.render(React.createElement(App)));
 await waitUntil(()=>!!el(bank?'quiz-bank-station':'quiz-station'));
}
async function back(){const before=location.hash;await act(async()=>{history.back();await new Promise(r=>setTimeout(r,30));});await waitUntil(()=>location.hash!==before);}
function pointer(target:EventTarget,type:string,x:number,y:number){const e=new dom!.window.MouseEvent(type,{bubbles:true,clientX:x,clientY:y,button:0});Object.defineProperties(e,{pointerId:{value:1},isPrimary:{value:true},pointerType:{value:'touch'}});act(()=>target.dispatchEvent(e));}
async function finishQuiz(){
 for(let i=0;i<12&&!el('quiz-finished');i++){
  const slot=must('slot'),answer=slot.getAttribute('data-expected')!;
  const tile=document.querySelector<HTMLElement>(`[data-testid="tile"][data-char="${answer}"]`)!;
  expect(tile).toBeTruthy();vi.spyOn(slot,'getBoundingClientRect').mockReturnValue({x:100,y:100,left:100,right:180,top:100,bottom:180,width:80,height:80,toJSON:()=>({})});
  pointer(tile,'pointerdown',10,10);pointer(window,'pointerup',140,140);
  await act(async()=>{await new Promise(r=>setTimeout(r,440));});
  await click(must('btn-next'));
 }
 expect(el('quiz-finished')).not.toBeNull();
}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.restoreAllMocks();vi.unstubAllGlobals();root=undefined;dom=undefined;});
test('小測驗瀏覽器返回原完成頁，第二次回地圖新進必須第一題',async()=>{
 await open(quizFixture as unknown as Lesson,false);await click(must('quiz-station'));await finishQuiz();
 expect(must('quiz-stars').getAttribute('data-stars')).toBe('3');
 await click(must('btn-next-stage'));await waitUntil(()=>location.hash.includes('/char/'));
 await back();await waitUntil(()=>!!el('quiz-finished'));expect(must('quiz-stars').getAttribute('data-stars')).toBe('3');
 await back();await waitUntil(()=>!!el('quiz-station'));await click(must('quiz-station'));
 console.log('quiz fresh finished',!!el('quiz-finished'),'progress',el('quiz-progress')?.textContent);
 expect(el('quiz-finished')).toBeNull();expect(el('quiz-progress')?.textContent).toContain('第 1 題');expect(el('hearts')?.getAttribute('data-hearts')).toBe('5');
 expect(JSON.parse(localStorage.getItem('chinesewords-progress')!).quizStars['k1-01'][0]).toBe(3);
});
test('題庫瀏覽器返回原完成頁，第二次回地圖新進必須第一題',async()=>{
 const lesson=bankFixture as unknown as Lesson;await open(lesson,true);await click(must('quiz-bank-station'));
 const bank=questionSequence(lesson.quizBank??[],i=>`${i.stem}|${i.answer}`,i=>i.stem);
 for(const item of bank){expect(must('quiz-bank-stem').textContent).toBe(item.stem);const choice=[...document.querySelectorAll<HTMLElement>('[data-testid="quiz-bank-choice"]')].find(e=>e.textContent?.trim()===item.answer)!;await click(choice);await click(must('btn-bank-next'));}
 expect(el('quiz-bank-finished')).not.toBeNull();await click(must('btn-bank-next-stage'));await waitUntil(()=>location.hash.endsWith('/story'));
 await back();await waitUntil(()=>!!el('quiz-bank-finished'));await back();await waitUntil(()=>!!el('quiz-bank-station'));await click(must('quiz-bank-station'));
 console.log('bank fresh finished',!!el('quiz-bank-finished'),'progress',el('quiz-bank-progress')?.textContent);
 expect(el('quiz-bank-finished')).toBeNull();expect(el('quiz-bank-progress')?.textContent).toContain('第 1 題');
 expect(JSON.parse(localStorage.getItem('chinesewords-progress')!).quizStars[lesson.id]).toEqual(lesson.quizzes.map(()=>1));
});
