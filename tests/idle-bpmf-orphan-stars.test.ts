import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../src/App';
import index from '../public/content/index.json';
import lesson10 from '../public/content/bpmf-10.json';
import { deserializeProgress, serializeProgress } from '../src/progress/backup';

const mocks = vi.hoisted(() => ({ index: vi.fn(), lesson: vi.fn() }));
vi.mock('../src/data/load', () => ({ loadIndex: mocks.index, loadLesson: mocks.lesson }));
vi.mock('../src/progress/foreground-time', () => ({ trackForegroundTime: () => () => {} }));
vi.mock('../src/art/Art', () => ({ Art: () => null, ArtStars: () => null, ScreenBg: () => null }));
vi.mock('../src/components/ParentFeedback', () => ({ ParentFeedback: () => null }));

let dom: JSDOM | undefined;
let root: Root | undefined;
const key = 'bpmf-progress';
const target = 'bpmf-10';
function fixture(last: number) {
  // 6 courses have both ordinary and picture quiz 3 stars (36);
  // course 7 has ordinary quiz 3 stars and last picture score 0/1.
  const quizStars: Record<string, (number|null)[]> = {};
  for (let i=1;i<=7;i++) quizStars['bpmf-0'+i] = [3,...Array(9).fill(null), i===7 ? last : 3];
  quizStars['old-course'] = [3];
  return deserializeProgress(JSON.stringify({version:1, quizStars}));
}
async function open(hash: string, last: number, deferred=false) {
  const vc = new VirtualConsole();
  dom = new JSDOM('<div id="root"></div>', { url:'https://example.test/'+hash, virtualConsole:vc, pretendToBeVisual:true });
  for (const name of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent','requestAnimationFrame','cancelAnimationFrame','scrollY']) {
    vi.stubGlobal(name, name==='window' ? dom.window : (dom.window as any)[name]);
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('__BUILD_TIME__','test');
  vi.spyOn(dom.window,'scrollTo').mockImplementation(()=>{});
  localStorage.setItem('bpmf-voice-note-seen','1');
  localStorage.setItem(key,serializeProgress(fixture(last)));
  let resolve: (value: unknown)=>void = ()=>{};
  mocks.index.mockImplementation(()=>deferred ? new Promise(r=>{resolve=r;}) : Promise.resolve(index));
  mocks.lesson.mockImplementation(async (id)=>{ if(id!==target) throw Error('unexpected lesson'); return lesson10; });
  root=createRoot(document.getElementById('root')!);
  await act(async()=>{root!.render(React.createElement(App));});
  return { resolve: async()=>{await act(async()=>{resolve(index);});} };
}
function card() {return document.querySelector<HTMLElement>('[data-lesson="bpmf-10"]')!;}
function stars() {return document.querySelector('[data-testid="home-quiz-stars"]')?.textContent;}
function map() {return document.querySelector('.map-title')?.textContent;}
afterEach(async ()=>{
  if(root) await act(async()=>root!.unmount());
  dom?.window.close(); vi.restoreAllMocks(); vi.unstubAllGlobals(); mocks.index.mockReset(); mocks.lesson.mockReset();
  root=undefined; dom=undefined;
});

test('舊課3星不計入幼稚園現有39星，首頁可開新課且原備份不刪資料',async()=>{
  await open('#/',0);
  expect(stars()).toContain('39 顆星');
  expect(card().getAttribute('data-support-locked')).toBe('false');
  await act(async()=>card().click());
  expect(map()).toContain(lesson10.title);
  expect(JSON.parse(localStorage.getItem(key)!).quizStars['old-course']).toEqual([3]);
});
test('深連結在教材索引未回來前不因舊課星數錯誤跳回首頁',async()=>{
  const ctx=await open('#/lesson/bpmf-10',0,true);
  expect(location.hash).toBe('#/lesson/bpmf-10');
  expect(mocks.lesson).not.toHaveBeenCalled();
  await ctx.resolve();
  expect(map()).toContain(lesson10.title);
  expect(mocks.lesson).toHaveBeenCalledTimes(1);
});
test('合法40星仍鎖新課，首頁和直開一致',async()=>{
  await open('#/lesson/bpmf-10',1);
  expect(location.hash).toBe('#/');
  expect(stars()).toContain('40 顆星');
  expect(card().getAttribute('data-support-locked')).toBe('true');
  expect(mocks.lesson).not.toHaveBeenCalled();
});
