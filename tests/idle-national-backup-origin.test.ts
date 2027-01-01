import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../src/App';
import { deserializeProgress, serializeProgress } from '../src/progress/backup';
import { emptyProgress } from '../src/progress/progress';

vi.mock('../src/data/load', () => ({ loadIndex: async () => ({ grades: [], versions: [] }), loadLesson: async () => { throw Error('not needed'); } }));
vi.mock('../src/progress/foreground-time', () => ({ trackForegroundTime: () => () => {} }));
vi.mock('../src/art/Art', async (importOriginal) => ({ ...await importOriginal<typeof import('../src/art/Art')>(), Art: () => null, ArtStars: () => null, ScreenBg: () => null }));
vi.mock('../src/speech/say', async (importOriginal) => ({ ...await importOriginal<typeof import('../src/speech/say')>(), preloadVoice: () => {} }));
vi.mock('../src/components/ParentFeedback', () => ({ ParentFeedback: () => null }));

let dom: JSDOM | undefined;
let root: Root | undefined;
const saved = { ...emptyProgress(), quizStars: {'hanlin-g1-a-l01':[3]}, totalSeconds: 120 };
const foreign = { version:1, chars:{}, quizStars:{'bpmf-01':[3]}, quizMistakes:[], storyRead:{}, totalSeconds:900 };
async function open() {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/#/parent', virtualConsole: new VirtualConsole(), pretendToBeVisual:true });
  for(const k of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent','MutationObserver','requestAnimationFrame','cancelAnimationFrame']) vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  Object.defineProperty(dom.window,'matchMedia',{value:(query:string)=>({matches:false,media:query,addEventListener:()=>{},removeEventListener:()=>{}})});
  localStorage.setItem('chinesewords-progress', JSON.stringify(saved));
  root=createRoot(document.getElementById('root')!);
  await act(async()=>root!.render(React.createElement(App)));
}
async function choose(data: unknown) {
  const input=document.querySelector('input[type=file]')!;
  Object.defineProperty(input,'files',{configurable:true,value:[{name:'backup.json',size:100,text:async()=>JSON.stringify(data)}]});
  await act(async()=>input.dispatchEvent(new dom!.window.Event('change',{bubbles:true})));
}
afterEach(async()=>{
  if(root) await act(async()=>root!.unmount());
  dom?.window.close();root=undefined;dom=undefined;vi.restoreAllMocks();vi.unstubAllGlobals();
});
test('幼稚園舊版備份不能進入國小取代確認',async()=>{
  await open(); await choose(foreign);
  const confirm=document.querySelector('[aria-label=確認匯入]');
  console.log('foreign confirm visible',!!confirm);
  expect(confirm).toBeNull();
  expect(document.body.textContent).toContain('沒有匯入');
  expect(JSON.parse(localStorage.getItem('chinesewords-progress')!)).toEqual(saved);
});
test('明示其他 App 的空備份也拒絕',()=>{
  expect(()=>deserializeProgress(JSON.stringify({...emptyProgress(),backupApp:'bpmf'}))).toThrow();
});
test('新備份明示來源且可完整匯回',()=>{
  const exportText=serializeProgress(saved);
  expect(JSON.parse(exportText).backupApp).toBe('chinesewords');
  expect(deserializeProgress(exportText)).toEqual(saved);
});
test('既有無標記國小備份與舊未知課號仍可讀',()=>{
  const old={...saved,quizStars:{...saved.quizStars,'old-course':[2]}};
  expect(deserializeProgress(JSON.stringify(old))).toEqual(old);
});
test.each(['chars','quizStars','storyRead','quizMistakes'])('rejects kindergarten-only old file identified by %s',(field)=>{
  const id='bpmf-03';
  const date='2026-01-01T00:00:00Z';
  const fields: Record<string,unknown>={
    chars:{[id]:{'一':{learnedAt:date,lastPracticedAt:date,writeCount:1,mistakes:0}}},
    quizStars:{[id]:[1]},storyRead:{[id]:true},
    quizMistakes:[{lessonId:id,quizIndex:0,itemIndex:0,chose:'一',at:date}],
  };
  expect(()=>deserializeProgress(JSON.stringify({...emptyProgress(),[field]:fields[field]}))).toThrow();
});
test('old mixed known elementary + orphaned kindergarten entries stays readable',()=>{
  const old={...saved,quizStars:{...saved.quizStars,'bpmf-02':[2]}};
  expect(deserializeProgress(JSON.stringify(old))).toEqual(old);
});
test('legacy empty without identity still imports in original format',()=>{
  expect(deserializeProgress(JSON.stringify(emptyProgress()))).toEqual(emptyProgress());
});
test('wrong marked app is denied even with an elementary lesson and invalid null marker denied',()=>{
  expect(()=>deserializeProgress(JSON.stringify({...saved,backupApp:'bpmf'}))).toThrow();
  expect(()=>deserializeProgress(JSON.stringify({...saved,backupApp:null}))).toThrow();
});
test('legacy valid national dictation record identifies a mixed old backup',()=>{
  const legacy={...emptyProgress(),quizStars:{'bpmf-01':[2]},dictation:{'hanlin-g1-a-l01':{'一':{pending:true,attempts:1,lastScore:80,updatedAt:'2026-01-01T00:00:00Z'}}}};
  expect(deserializeProgress(JSON.stringify(legacy))).toEqual(legacy);
});
test('legacy valid national exam identifies a mixed old backup', async()=>{
  const {createSession}=await import('../src/exam-review/review');
  const examSession=createSession('kangxuan',1,'上','custom',{from:0,to:0},[{char:'一',lessonId:'k1-00',lesson:0}],42,[0]);
  const legacy={...emptyProgress(),quizStars:{'bpmf-01':[2]},examSession};
  expect(deserializeProgress(JSON.stringify(legacy))).toEqual(legacy);
});
test('legacy lower semester alias k1b identifies national backup, even with an old orphan',()=>{
  const legacy={...emptyProgress(),quizStars:{'bpmf-01':[2],'k1b-03':[3]}};
  expect(deserializeProgress(JSON.stringify(legacy))).toEqual(legacy);
});
