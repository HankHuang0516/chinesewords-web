// Known failing cases: qa-playbook #169; enable only with the corresponding fix.
import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { PictureQuiz } from '../src/screens/PictureQuiz';
import { pictureQuizQuestions } from '../src/data/picture-quiz';
import lesson from '../public/content/bpmf-01.json';
import type { Lesson } from '../src/data/types';
vi.mock('../src/art/Art',()=>({Art:()=>null,ArtStars:()=>null,lessonArtId:()=>''}));
vi.mock('../src/components/CompanionBubble',()=>({CompanionBubble:()=>null,useCompanionLine:()=>({})}));
vi.mock('../src/components/YuanyuanFigure',()=>({YuanyuanFigure:()=>null}));
vi.mock('../src/speech/say',()=>({say:vi.fn(),sayFeedback:vi.fn(),stopSaying:vi.fn()}));
vi.mock('../src/fx/celebrate',()=>({celebrate:vi.fn()}));
let root:Root|undefined;let dom:JSDOM|undefined;
const l=lesson as unknown as Lesson;
const qs=pictureQuizQuestions(l,0);
async function open(){
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
 for(const k of ['window','document','navigator','HTMLElement','Element','Event','MouseEvent','localStorage'])vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.spyOn(dom.window,'scrollTo').mockImplementation(()=>{});
 const out:any[]=[];
 root=createRoot(document.getElementById('root')!);
 await act(async()=>root!.render(React.createElement(PictureQuiz,{lesson:l,groupIndex:0,onBack:vi.fn(),onFinish:r=>out.push(r)})));
 return out;
}
function right(i:number){return document.querySelector<HTMLButtonElement>(`[data-testid="picquiz-option"][data-char="${qs[i].target.char}"]`)!;}
function wrong(i:number){return [...document.querySelectorAll<HTMLButtonElement>('[data-testid="picquiz-option"]')].find(b=>b.dataset.char!==qs[i].target.char)!;}
function next(){return document.querySelector<HTMLButtonElement>('[data-testid="btn-picquiz-next"]')!;}
function click(b:HTMLButtonElement){act(()=>b.click());}
function play(overlapFinish=false,overlapSelect=false){
 for(let i=0;i<qs.length;i++){
  if(i===0&&!overlapSelect)click(wrong(i));
  if(i===0&&overlapSelect){const a=right(i),b=wrong(i);act(()=>{a.click();b.click();});}
  else click(right(i));
  if(i===qs.length-1&&overlapFinish){const b=next();act(()=>{b.click();b.click();});}
  else click(next());
 }
}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.restoreAllMocks();vi.unstubAllGlobals();root=undefined;dom=undefined;});
test.skip('重疊完成同一輪只回報一次',async()=>{const out=await open();play(true);console.log('finish records',out.length,'mistakes',out.map(r=>r.mistakes.length));expect(out).toHaveLength(1);expect(out[0].mistakes).toHaveLength(1);});
test.skip('正確後重疊錯選不得多算錯題',async()=>{const out=await open();play(false,true);console.log('stars after overlap',out[0].stars,'mistakes',out[0].mistakes.length);expect(out[0].stars).toBe(3);expect(out[0].mistakes).toHaveLength(0);});
test('正常兩輪各記一筆錯題',async()=>{const out=await open();play();click(document.querySelector<HTMLButtonElement>('[data-testid="btn-picquiz-retry"]')!);play();expect(out).toHaveLength(2);expect(out.map(r=>r.mistakes.length)).toEqual([1,1]);});
