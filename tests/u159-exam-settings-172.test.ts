import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React,{act} from 'react';
import { createRoot,type Root } from 'react-dom/client';
import { ExamRangeSettings,ExamReview } from '../src/screens/ExamReview';
import { rangeKey,customKey } from '../src/exam-review/review';
import indexJson from '../public/content/index.json';
import type { LessonIndex } from '../src/data/types';

vi.mock('../src/art/Art',async(io)=>({...await io<typeof import('../src/art/Art')>(),Art:()=>null,ArtStars:()=>null,ScreenBg:()=>null}));
const index=indexJson as unknown as LessonIndex;
const key='chinesewords-exam-review-settings', ck=customKey('kangxuan',1,'上'),rk=rangeKey('kangxuan',1,'上','final');
let root:Root|undefined,dom:JSDOM|undefined;
const read=()=>JSON.parse(localStorage.getItem(key)??'null');
const write=(data:unknown)=>localStorage.setItem(key,JSON.stringify(data));
const parent=(s:string)=>document.querySelector<HTMLButtonElement>('#parent '+s)!;
const exam=(id:string)=>document.querySelector<HTMLButtonElement>(`#exam [data-testid="${id}"]`)!;
const click=(b:HTMLElement)=>act(()=>b.click());
const endMinus=()=>parent('[aria-label="期末範圍結束課減一"]');
const startPlus=()=>parent('[aria-label="期末範圍起始課加一"]');
function seed(extra:Record<string,unknown>={}){return{ranges:{},grade6Lesson9:false,customLessons:{[ck]:[1]},zhuyinHint:false,customExcludedChars:{},...extra}}
async function open(value=seed()){
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/#/exam-review',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 for(const k of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent','StorageEvent','requestAnimationFrame','cancelAnimationFrame','scrollY']){
   const v=k==='window'?dom.window:(dom.window as any)[k];vi.stubGlobal(k,typeof v==='function'&&['requestAnimationFrame','cancelAnimationFrame'].includes(k)?v.bind(dom.window):v);
 }
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('scrollTo',()=>{});vi.spyOn(dom.window,'scrollTo').mockImplementation(()=>{});
 write(value);root=createRoot(document.getElementById('root')!);await act(async()=>root!.render(React.createElement(React.Fragment,null,React.createElement('div',{id:'parent'},React.createElement(ExamRangeSettings,{index})),React.createElement('div',{id:'exam'},React.createElement(ExamReview,{index,onBack:()=>{},readSession:()=>null,saveSession:()=>true})))));
 click(exam('exam-kind-custom'));
}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.restoreAllMocks();vi.unstubAllGlobals();root=undefined;dom=undefined;});
test('家長先改期末範圍，已開著的總複習再挑課不清掉家長設定',async()=>{
 await open();click(endMinus());const expected=read().ranges[rk];expect(expected).toBeTruthy();click(exam('exam-lesson-2'));
 console.log('range then lesson',JSON.stringify(read()));expect(read().ranges[rk]).toEqual(expected);expect(read().customLessons[ck]).toEqual([1,2]);
});
test('總複習先改挑課，已開著的家長頁再改範圍仍保留新挑課',async()=>{
 await open();click(exam('exam-lesson-2'));expect(read().customLessons[ck]).toEqual([1,2]);click(endMinus());
 console.log('lesson then range',JSON.stringify(read()));expect(read().customLessons[ck]).toEqual([1,2]);expect(read().ranges[rk]).toBeTruthy();
});
test('另一分頁改課次、注音及取消字後，舊頁再勾第三課只追加該課',async()=>{
 await open();write(seed({customLessons:{[ck]:[2]},zhuyinHint:true,customExcludedChars:{[ck]:['手']}}));click(exam('exam-lesson-3'));
 const d=read();console.log('stale lesson',JSON.stringify(d));expect(d.customLessons[ck]).toEqual([2,3]);expect(d.zhuyinHint).toBe(true);expect(d.customExcludedChars[ck]).toEqual(['手']);
});
test('另一分頁先取消手和開注音，舊頁取消拍須保留另一字和注音',async()=>{
 await open();write(seed({zhuyinHint:true,customExcludedChars:{[ck]:['手']}}));click(exam('exam-char-拍'));
 const d=read();console.log('stale char',JSON.stringify(d));expect(new Set(d.customExcludedChars[ck])).toEqual(new Set(['手','拍']));expect(d.zhuyinHint).toBe(true);
});
test('同一範圍另一分頁縮短結束課，舊頁增加起始課不覆蓋結束課',async()=>{
 await open(seed({ranges:{[rk]:{from:0,to:5}}}));write(seed({ranges:{[rk]:{from:0,to:4}}}));click(startPlus());
 console.log('independent endpoints',JSON.stringify(read().ranges[rk]));expect(read().ranges[rk]).toEqual({from:1,to:4});
});
test('讀取被拒絕時不以舊state覆蓋設定，畫面明示未儲存',async()=>{
 await open();const other=seed({zhuyinHint:true,customLessons:{[ck]:[2]}});write(other);
 const storage=dom!.window.Storage.prototype;const get=storage.getItem;let deny=true;
 vi.spyOn(storage,'getItem').mockImplementation(function(this:Storage,k:string){if(deny&&k===key)throw new Error('read denied');return get.call(this,k);});
 click(exam('exam-lesson-3'));deny=false;console.log('read refused',JSON.stringify(read()),'status',document.querySelector('#exam')?.textContent?.includes('原有設定未變更'));
 expect(read()).toEqual(other);expect(document.querySelector('#exam')?.textContent).toContain('原有設定未變更');expect(exam('exam-lesson-3').getAttribute('aria-pressed')).toBe('false');
});
test('寫入被拒絕時不假稱已勾選，恢復後可正常修改',async()=>{
 await open();const old=read(),storage=dom!.window.Storage.prototype,set=storage.setItem;let deny=true;
 vi.spyOn(storage,'setItem').mockImplementation(function(this:Storage,k:string,v:string){if(deny&&k===key)throw new Error('write denied');return set.call(this,k,v);});
 click(exam('exam-lesson-2'));deny=false;console.log('write refused',JSON.stringify(read()),'visible',exam('exam-lesson-2').getAttribute('aria-pressed'));
 expect(read()).toEqual(old);expect(exam('exam-lesson-2').getAttribute('aria-pressed')).toBe('false');expect(document.querySelector('#exam')?.textContent).toContain('原有設定未變更');click(exam('exam-lesson-2'));expect(read().customLessons[ck]).toEqual([1,2]);
});
test('跨分頁storage事件後切換到最新範圍，不必重開頁',async()=>{
 await open();const other=seed({customLessons:{[ck]:[2]},zhuyinHint:true});write(other);
 act(()=>window.dispatchEvent(new StorageEvent('storage',{key,newValue:JSON.stringify(other)})));
 console.log('storage event UI',exam('exam-lesson-2').getAttribute('aria-pressed'),exam('exam-zhuyin-hint').getAttribute('aria-pressed'));
 expect(exam('exam-lesson-1').getAttribute('aria-pressed')).toBe('false');expect(exam('exam-lesson-2').getAttribute('aria-pressed')).toBe('true');expect(exam('exam-zhuyin-hint').getAttribute('aria-pressed')).toBe('true');
});
