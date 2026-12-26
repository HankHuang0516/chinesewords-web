import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React,{act} from 'react';
import { createRoot,type Root } from 'react-dom/client';
import App from '../src/App';
import { Quiz, clearQuizReturn } from '../src/screens/Quiz';
import { QuizBank, clearQuizBankReturn } from '../src/screens/QuizBank';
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
 for(const name of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Node','Event','MouseEvent','KeyboardEvent','MutationObserver','requestAnimationFrame','cancelAnimationFrame','scrollY']){const v=name==='window'?dom.window:(dom.window as any)[name];vi.stubGlobal(name,typeof v==='function'&&['requestAnimationFrame','cancelAnimationFrame'].includes(name)?v.bind(dom.window):v);}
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
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.restoreAllMocks();vi.unstubAllGlobals();root=undefined;dom=undefined;clearQuizReturn();clearQuizBankReturn();});

const shortQuiz={...quizFixture,quizzes:[{...quizFixture.quizzes[0],items:quizFixture.quizzes[0].items.slice(0,2)}]} as unknown as Lesson;
const shortBank={...bankFixture,quizBank:bankFixture.quizBank!.slice(0,2)} as unknown as Lesson;
const header=()=>document.querySelector<HTMLButtonElement>('button[aria-label="回地圖"]')!;
async function remountQuiz(onBack:()=>void,onFinish:(r:any)=>void,onNextStage?:()=>void){
 if(root)await act(async()=>root!.unmount());root=createRoot(document.getElementById('root')!);
 await act(async()=>root!.render(React.createElement(Quiz,{lesson:shortQuiz,quizIndex:0,onBack,onFinish,onNextStage,guidesSeen:{'quiz:k1-01:0':true},onGuideSeen:()=>{}})));
}
async function quizComponent(hasNext=true){
 clearQuizReturn();await open(quizFixture as unknown as Lesson,false);const onBack=vi.fn(),onNextStage=vi.fn(),onFinish=vi.fn();
 await remountQuiz(onBack,onFinish,hasNext?onNextStage:undefined);return {onBack,onNextStage,onFinish};
}
async function exhaustQuiz(){
 const slot=must('slot');const answer=slot.getAttribute('data-expected');
 const wrong=[...document.querySelectorAll<HTMLElement>('[data-testid="tile"]')].find(t=>t.dataset.char!==answer)!;
 vi.spyOn(slot,'getBoundingClientRect').mockReturnValue({x:100,y:100,left:100,right:180,top:100,bottom:180,width:80,height:80,toJSON:()=>({})});
 for(let i=0;i<5;i++){pointer(wrong,'pointerdown',10,10);pointer(window,'pointerup',140,140);}
 expect(el('quiz-exhausted')).not.toBeNull();
}
const exhaustedRetry=()=>[...document.querySelectorAll('button')].find(b=>b.textContent?.trim()==='再挑戰一次')!;
const exhaustedBack=()=>[...document.querySelectorAll('button')].find(b=>!b.hasAttribute('aria-label')&&b.textContent?.trim()==='回地圖')!;
const escape=()=>document.dispatchEvent(new dom!.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
async function bankComponent(hasNext=true){
 clearQuizBankReturn();await open(bankFixture as unknown as Lesson,true);if(root)await act(async()=>root!.unmount());
 const onBack=vi.fn(),onNextStage=vi.fn();root=createRoot(document.getElementById('root')!);
 await act(async()=>root!.render(React.createElement(QuizBank,{lesson:shortBank,onBack,onNextStage:hasNext?onNextStage:undefined})));
 return {onBack,onNextStage};
}
async function finishBank(){
 const b=questionSequence(shortBank.quizBank!,i=>`${i.stem}|${i.answer}`,i=>i.stem);
 for(const item of b){const right=[...document.querySelectorAll<HTMLElement>('[data-testid="quiz-bank-choice"]')].find(x=>x.textContent?.trim()===item.answer)!;await click(right);await click(must('btn-bank-next'))}
 expect(el('quiz-bank-finished')).not.toBeNull();
}
test('實際 App 小測驗重玩與晚到下一關，只開新一輪且三星不變',async()=>{
 await open(quizFixture as unknown as Lesson,false);await click(must('quiz-station'));await finishQuiz();
 const a=must('btn-replay'),b=must('btn-next-stage');await act(async()=>{a.click();b.click();await new Promise(r=>setTimeout(r,30))});
 console.log('app retry next',location.hash,!!el('quiz-progress'));expect(location.hash).toContain('/quiz/0');expect(el('quiz-progress')?.textContent).toContain('第 1 題');
 expect(JSON.parse(localStorage.getItem('chinesewords-progress')!).quizStars['k1-01'][0]).toBe(3);
});
test('小測驗先下一關再晚到重玩，返回還是原結果',async()=>{
 const c=await quizComponent();await finishQuiz();const a=must('btn-replay'),b=must('btn-next-stage');act(()=>{b.click();a.click()});
 console.log('next retry',c.onNextStage.mock.calls.length,!!el('quiz-finished'));expect(c.onNextStage).toHaveBeenCalledTimes(1);expect(el('quiz-finished')).not.toBeNull();
 await remountQuiz(c.onBack,c.onFinish,c.onNextStage);expect(el('quiz-finished')).not.toBeNull();expect(c.onFinish).toHaveBeenCalledTimes(1);await click(must('btn-replay'));expect(el('quiz-progress')?.textContent).toContain('第 1 題');
});
test('小測驗完成連點下一關只交棒一次',async()=>{
 const c=await quizComponent();await finishQuiz();const b=must('btn-next-stage');act(()=>{b.click();b.click()});console.log('double next',c.onNextStage.mock.calls.length);expect(c.onNextStage).toHaveBeenCalledTimes(1);
});
test('小測驗完成底部回地圖與標頭只交棒一次',async()=>{
 const c=await quizComponent(false);await finishQuiz();const a=must('btn-back-map'),b=header();act(()=>{a.click();b.click()});console.log('double back',c.onBack.mock.calls.length);expect(c.onBack).toHaveBeenCalledTimes(1);
});
test('完成重玩後晚到標頭不得返回',async()=>{
 const c=await quizComponent();await finishQuiz();const a=must('btn-replay'),b=header();act(()=>{a.click();b.click()});console.log('retry header',c.onBack.mock.calls.length);expect(c.onBack).not.toHaveBeenCalled();
});
test('完成先下一關再晚到標頭不得清返回結果',async()=>{
 const c=await quizComponent();await finishQuiz();const a=must('btn-next-stage'),b=header();act(()=>{a.click();b.click()});
 console.log('next header',c.onNextStage.mock.calls.length,c.onBack.mock.calls.length);expect(c.onNextStage).toHaveBeenCalledTimes(1);expect(c.onBack).not.toHaveBeenCalled();await remountQuiz(c.onBack,c.onFinish,c.onNextStage);expect(el('quiz-finished')).not.toBeNull();
});
test('耗盡五心重玩後晚到回地圖不得離開',async()=>{
 const c=await quizComponent();await exhaustQuiz();const a=exhaustedRetry(),b=exhaustedBack();act(()=>{a.click();b.click()});
 console.log('exhausted retry back',c.onBack.mock.calls.length,!!el('quiz-progress'));expect(c.onBack).not.toHaveBeenCalled();expect(el('quiz-progress')).not.toBeNull();expect(c.onFinish).toHaveBeenCalledTimes(1);
});
test('耗盡五心先回地圖再晚到重玩不清結果',async()=>{
 const c=await quizComponent();await exhaustQuiz();const a=exhaustedRetry(),b=exhaustedBack();act(()=>{b.click();a.click()});
 console.log('exhausted back retry',c.onBack.mock.calls.length,!!el('quiz-exhausted'));expect(c.onBack).toHaveBeenCalledTimes(1);expect(el('quiz-exhausted')).not.toBeNull();
});
test('耗盡五心重玩後晚到面板 Escape 不得返回',async()=>{
 const c=await quizComponent();await exhaustQuiz();const a=exhaustedRetry();act(()=>{a.click();escape()});console.log('retry escape',c.onBack.mock.calls.length);expect(c.onBack).not.toHaveBeenCalled();
});
test('耗盡五心面板 Escape 與底部返回只交棒一次',async()=>{
 const c=await quizComponent();await exhaustQuiz();const b=exhaustedBack();act(()=>{escape();b.click()});console.log('escape back',c.onBack.mock.calls.length);expect(c.onBack).toHaveBeenCalledTimes(1);
});
test('小測驗正常答題中標頭回地圖仍可用',async()=>{const c=await quizComponent();await click(header());expect(c.onBack).toHaveBeenCalledTimes(1)});
test('題庫完成重玩後晚到標頭不返回',async()=>{const c=await bankComponent();await finishBank();const a=must('btn-bank-replay'),b=header();act(()=>{a.click();b.click()});console.log('bank retry header',c.onBack.mock.calls.length);expect(c.onBack).not.toHaveBeenCalled()});
test('題庫完成先下一關後晚到標頭不清除返回狀態',async()=>{
 const c=await bankComponent();await finishBank();const a=must('btn-bank-next-stage'),b=header();act(()=>{a.click();b.click()});
 console.log('bank next header',c.onNextStage.mock.calls.length,c.onBack.mock.calls.length);expect(c.onNextStage).toHaveBeenCalledTimes(1);expect(c.onBack).not.toHaveBeenCalled();
 await act(async()=>root!.unmount());root=createRoot(document.getElementById('root')!);await act(async()=>root!.render(React.createElement(QuizBank,{lesson:shortBank,...c})));expect(el('quiz-bank-finished')).not.toBeNull();await click(must('btn-bank-replay'));expect(el('quiz-bank-progress')?.textContent).toContain('第 1 題');
});
test('題庫完成底部與標頭返回只能交棒一次',async()=>{const c=await bankComponent(false);await finishBank();const a=must('btn-bank-back-map'),b=header();act(()=>{a.click();b.click()});console.log('bank double back',c.onBack.mock.calls.length);expect(c.onBack).toHaveBeenCalledTimes(1)});
test('題庫正常作答中標頭仍可回地圖',async()=>{const c=await bankComponent();await click(header());expect(c.onBack).toHaveBeenCalledTimes(1)});
test('小測驗標頭先返回，晚到下一關不留下完成暫存',async()=>{
 const c=await quizComponent();await finishQuiz();const a=header(),b=must('btn-next-stage');act(()=>{a.click();b.click()});
 console.log('header first next',c.onBack.mock.calls.length,c.onNextStage.mock.calls.length);expect(c.onBack).toHaveBeenCalledTimes(1);expect(c.onNextStage).not.toHaveBeenCalled();
 await remountQuiz(c.onBack,c.onFinish,c.onNextStage);expect(el('quiz-finished')).toBeNull();
});
test('題庫標頭先返回，晚到下一關不得交棒',async()=>{
 const c=await bankComponent();await finishBank();const a=header(),b=must('btn-bank-next-stage');act(()=>{a.click();b.click()});
 console.log('bank header first next',c.onBack.mock.calls.length,c.onNextStage.mock.calls.length);expect(c.onBack).toHaveBeenCalledTimes(1);expect(c.onNextStage).not.toHaveBeenCalled();
});
