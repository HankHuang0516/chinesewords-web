import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../src/App';
import { emptyProgress, markLearned } from '../src/progress/progress';
import first from '../public/content/bpmf-01.json';
import second from '../public/content/bpmf-02.json';
import third from '../public/content/bpmf-03.json';

const ctx = vi.hoisted(() => ({
  mode: 'all' as 'all'|'404'|'pending',
  release: undefined as undefined|((v:unknown)=>void),
}));
vi.mock('../src/data/load',async()=>{
  const {default:index}=await import('../public/content/index.json');
  const {default:first}=await import('../public/content/bpmf-01.json');
  const {default:second}=await import('../public/content/bpmf-02.json');
  const {default:third}=await import('../public/content/bpmf-03.json');
  const grade=index.grades[0], term=grade.terms[0];
  return {
    loadIndex:async()=>({...index,grades:[{...grade,terms:[{...term,lessons:term.lessons.slice(0,3)}]}]}),
    loadLesson:async(id:string)=>{
      if(id===first.id)return first;
      if(id===third.id)return third;
      if(id!==second.id)throw new Error('unexpected fixture');
      if(ctx.mode==='404')throw new Error('HTTP 404');
      if(ctx.mode==='pending')return new Promise(resolve=>{ctx.release=resolve;});
      return second;
    },
  };
});
vi.mock('../src/progress/foreground-time',()=>({trackForegroundTime:()=>()=>{}}));
vi.mock('../src/art/Art',async(io)=>({...await io<typeof import('../src/art/Art')>(),Art:()=>null,ArtStars:()=>null,ScreenBg:()=>null}));
vi.mock('../src/components/ParentFeedback',()=>({ParentFeedback:()=>null}));
vi.mock('../src/support/events',()=>({maybeFirstComplete:()=>{},paySuccess:()=>{}}));
let root:Root|undefined,dom:JSDOM|undefined;
const key='bpmf-progress';
const ids=()=>[...document.querySelectorAll<HTMLElement>('[data-testid="parent-lesson"]')].map(e=>e.dataset.lesson);
const sections=()=>[...document.querySelectorAll<HTMLElement>('.parent-lesson')].map(e=>e.dataset.lesson??e.textContent?.trim());
const statuses=()=>[...document.querySelectorAll<HTMLElement>('[data-testid="parent-lesson-status"]')].map(e=>e.textContent?.trim());
const row=(id:string)=>document.querySelector<HTMLElement>(`[data-testid="parent-lesson"][data-lesson="${id}"]`);
let original='';
async function render(){root=createRoot(document.getElementById('root')!);await act(async()=>root!.render(React.createElement(App)));}
async function open(mode:typeof ctx.mode){
 ctx.mode=mode;ctx.release=undefined;
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/#/parent',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 for(const name of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent','requestAnimationFrame','cancelAnimationFrame','scrollY']){
   const v=name==='window'?dom.window:(dom.window as any)[name];vi.stubGlobal(name,typeof v==='function'&&['requestAnimationFrame','cancelAnimationFrame'].includes(name)?v.bind(dom.window):v);
 }
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('scrollTo',()=>{});vi.spyOn(dom.window,'scrollTo').mockImplementation(()=>{});
 let p=emptyProgress();for(const lesson of [first,second,third]){p=markLearned(p,lesson.id,lesson.chars[0].char);p.quizStars[lesson.id]=[2];}
 original=JSON.stringify(p);localStorage.setItem(key,original);localStorage.setItem('bpmf-voice-note-seen','1');await render();
}
function expectHealthy(){
 expect(row(first.id)?.textContent).toContain('完成 1／');
 expect(row(third.id)?.textContent).toContain('完成 1／');
 expect(localStorage.getItem(key)).toBe(original);
}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.restoreAllMocks();vi.unstubAllGlobals();root=undefined;dom=undefined;});
test('教材全成功：三課已有進度都照索引順序顯示',async()=>{
 await open('all');console.log('all rows',ids());expect(ids()).toEqual([first.id,second.id,third.id]);expectHealthy();expect(row(second.id)?.textContent).toContain('完成 1／');
});
test('一課404：其餘健康課次及本機進度不消失，失敗課有明確狀態',async()=>{
 await open('404');console.log('404 rows',ids(),'statuses',statuses());expect(ids()).toEqual([first.id,third.id]);expectHealthy();expect(statuses()).toEqual(['第 2 關教材暫無法載入']);expect(sections()).toEqual([first.id,'第 2 關教材暫無法載入',third.id]);
 // 模擬返回後重入：教材恢復時同一份既有進度再顯示。
 await act(async()=>root!.unmount());root=undefined;ctx.mode='all';await render();
 expect(ids()).toEqual([first.id,second.id,third.id]);expect(row(second.id)?.textContent).toContain('完成 1／');expectHealthy();
});
test('一課尚在重試：其餘已載入課先顯示，恢復時補回原順序',async()=>{
 await open('pending');console.log('pending rows',ids(),'statuses',statuses());expect(ids()).toEqual([first.id,third.id]);expectHealthy();expect(statuses()).toEqual(['第 2 關教材載入中']);
 await act(async()=>ctx.release!(second));console.log('recovered rows',ids());expect(ids()).toEqual([first.id,second.id,third.id]);expect(statuses()).toEqual([]);expect(row(second.id)?.textContent).toContain('完成 1／');expectHealthy();
});
