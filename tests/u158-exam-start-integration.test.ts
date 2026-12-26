import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../src/App';
import { createSession } from '../src/exam-review/review';
import lesson from '../public/content/k1-01.json';
const ctx = vi.hoisted(() => ({ resolve: undefined as undefined | ((x: unknown) => void), reject: undefined as undefined | ((x: unknown) => void), loads: 0 }));
vi.mock('../src/data/load', async () => { const {default:index}=await import('../public/content/index.json'); return { loadIndex: async () => index, loadLesson: () => { ctx.loads++; return new Promise((resolve,reject) => {ctx.resolve=resolve;ctx.reject=reject;}); } }; });
vi.mock('../src/progress/foreground-time', () => ({ trackForegroundTime: () => () => {} }));
vi.mock('../src/art/Art', async (io) => ({ ...await io<typeof import('../src/art/Art')>(), Art: () => null, ArtStars: () => null, ScreenBg: () => null }));
vi.mock('../src/components/ParentFeedback', () => ({ ParentFeedback: () => null }));
vi.mock('../src/speech/voice-library', async (io) => ({ ...await io<typeof import('../src/speech/voice-library')>(), preloadVoice: () => {} }));
vi.mock('../src/screens/DictationRecall', () => ({ DictationRecall: () => React.createElement('div',{'data-testid':'dictation-board'}) }));
const key='chinesewords-progress';
const prior=createSession('kangxuan',1,'上','custom',{from:2,to:2},[{char:'人',lessonId:'k1-02',lesson:2}],42,[2]);
let root: Root|undefined, dom:JSDOM|undefined, writes:number;
const el=(id:string)=>document.querySelector<HTMLButtonElement>(`[data-testid="${id}"]`)!;
const click=(b:HTMLButtonElement)=>act(()=>b.click());
const saved=()=>JSON.parse(localStorage.getItem(key)!).examSession;
async function open(){
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/#/exam-review',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 for(const name of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent','MutationObserver','requestAnimationFrame','cancelAnimationFrame','scrollY','scrollTo']) {
   const v=name==='window'?dom.window:(dom.window as any)[name];vi.stubGlobal(name,typeof v==='function'&&['requestAnimationFrame','cancelAnimationFrame','scrollTo'].includes(name)?v.bind(dom.window):v);
 }
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('scrollTo',()=>{});vi.spyOn(dom.window,'scrollTo').mockImplementation(()=>{});
 Object.defineProperty(dom.window,'matchMedia',{value:(query:string)=>({matches:false,media:query,addEventListener:()=>{},removeEventListener:()=>{}})});
 localStorage.setItem(key,JSON.stringify({version:1,chars:{},dictation:{},quizStars:{},quizMistakes:[],storyRead:{},totalSeconds:0,guidesSeen:{},examSession:prior}));
 localStorage.setItem('chinesewords-voice-note-seen','1');
 ctx.loads=0; writes=0;
 const push=history.pushState.bind(history);vi.spyOn(history,'pushState').mockImplementation((state,title,url)=>{if(state?.examReview==='writing')writes++;push(state,title,url);});
 root=createRoot(document.getElementById('root')!);await act(async()=>root!.render(React.createElement(App)));
 expect(el('exam-select')).not.toBeNull();click(el('exam-kind-custom'));click(el('exam-custom-clear'));click(el('exam-lesson-1'));
 expect(el('exam-start').disabled).toBe(false);
}
async function release(){await act(async()=>ctx.resolve!(lesson))}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.restoreAllMocks();vi.unstubAllGlobals();root=undefined;dom=undefined;});
test('合成版連點開始只載一次，教材到齊才存新版session並進寫字',async()=>{await open();const b=el('exam-start');act(()=>{b.click();b.click()});expect(saved()).toEqual(prior);expect(ctx.loads).toBe(1);expect(el('exam-lesson-1').disabled).toBe(true);await release();console.log('writes',writes,'lessons',saved().lessons);expect(writes).toBe(1);expect(saved().lessons).toEqual([1]);expect(el('dictation-board')).not.toBeNull();});
test('合成版載入時舊session不覆蓋，404保留範圍和原存檔',async()=>{await open();click(el('exam-start'));await act(async()=>ctx.reject!(new Error('404')));console.log('404 writes',writes,'prior seed',saved().seed);expect(writes).toBe(0);expect(saved()).toEqual(prior);expect(el('exam-load-error')).not.toBeNull();expect(el('exam-lesson-1').getAttribute('aria-pressed')).toBe('true');click(el('exam-start'));await release();expect(saved().lessons).toEqual([1]);});
test('合成版返回後舊教材完成不可寫入session或push歷史',async()=>{await open();click(el('exam-start'));click(el('btn-exam-back'));await release();console.log('abandoned writes',writes,'seed',saved().seed);expect(writes).toBe(0);expect(saved()).toEqual(prior);expect(el('dictation-board')).toBeNull();});
test('合成版等待教材時客製化注音切換鎖住',async()=>{await open();const hint=el('exam-zhuyin-hint');const initial=hint.getAttribute('aria-pressed');click(el('exam-start'));const locked=hint.disabled;click(hint);const visible=hint.getAttribute('aria-pressed');await release();console.log('hint locked',locked,'initial',initial,'visible after click',visible,'saved',saved().zhuyinHint);expect(locked).toBe(true);expect(visible).toBe(initial);});
test('合成版等待教材時不能取消待寫字',async()=>{await open();const char=el('exam-char-拍');const initial=char.getAttribute('aria-pressed');click(el('exam-start'));const locked=char.disabled;click(char);const visible=char.getAttribute('aria-pressed');await release();console.log('char locked',locked,'initial',initial,'visible after click',visible,'saved includes',!!saved().records['拍']);expect(locked).toBe(true);expect(visible).toBe(initial);});
test('合成版同一事件輪開始後不能切換注音或取消字',async()=>{
 await open();const hint=el('exam-zhuyin-hint'), char=el('exam-char-拍'), start=el('exam-start');
 const h=hint.getAttribute('aria-pressed'), c=char.getAttribute('aria-pressed');
 act(()=>{start.click();hint.click();char.click()});
 const changed=[hint.getAttribute('aria-pressed'),char.getAttribute('aria-pressed')];
 await release();
 console.log('same turn hint/char',h,c,'after',changed.join(','),'saved',saved().zhuyinHint,!!saved().records['拍']);
 expect(changed).toEqual([h,c]);
});
test('一般選字和注音可以修改，教材404回到選範圍後仍可操作',async()=>{
 await open();const hint=el('exam-zhuyin-hint'),char=el('exam-char-拍');
 expect(hint.disabled).toBe(false);expect(char.disabled).toBe(false);click(hint);click(char);
 expect(hint.getAttribute('aria-pressed')).toBe('true');expect(char.getAttribute('aria-pressed')).toBe('false');
 click(el('exam-start'));await act(async()=>ctx.reject!(new Error('404')));
 expect(hint.disabled).toBe(false);expect(char.disabled).toBe(false);click(hint);click(char);
 expect(hint.getAttribute('aria-pressed')).toBe('false');expect(char.getAttribute('aria-pressed')).toBe('true');
 console.log('normal and 404 recovery unlocked');
});
for(const [name, choose] of [
 ['取消課次',()=>el('exam-lesson-1')],
 ['改考試範圍',()=>el('exam-kind-final')],
 ['改版本',()=>[...document.querySelectorAll<HTMLButtonElement>('button')].find(b=>b.textContent?.trim()==='南一版')!],
 ['改年級',()=>[...document.querySelectorAll<HTMLButtonElement>('button')].find(b=>b.textContent?.trim().startsWith('二年級上'))!],
] as const)test(`開始同一事件輪已鎖住${name}`,async()=>{
 await open();const target=choose(),start=el('exam-start');const initial=target.getAttribute('aria-pressed');
 act(()=>{start.click();target.click()});
 const actual=target.getAttribute('aria-pressed');await release();
 console.log(name, 'initial',initial,'after',actual);
 expect(actual).toBe(initial);
});
