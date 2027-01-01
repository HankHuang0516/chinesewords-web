import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../src/App';
import { deserializeProgress, serializeProgress } from '../src/progress/backup';
import { emptyProgress } from '../src/progress/progress';

vi.mock('../src/data/load', () => ({ loadIndex: async () => ({ grades: [], versions: [] }), loadLesson: async () => { throw Error('not needed'); } }));
vi.mock('../src/progress/foreground-time', () => ({ trackForegroundTime: () => () => {} }));
vi.mock('../src/art/Art', () => ({ Art: () => null, ArtStars: () => null, ScreenBg: () => null }));
vi.mock('../src/components/ParentFeedback', () => ({ ParentFeedback: () => null }));

let dom: JSDOM | undefined;
let root: Root | undefined;
const saved = { ...emptyProgress(), quizStars: {'bpmf-01':[3]}, totalSeconds: 120 };
const national = { ...emptyProgress(), quizStars: {'hanlin-g1-a-l01':[3]}, totalSeconds: 900 };
async function open() {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/#/parent', virtualConsole: new VirtualConsole() });
  for(const k of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent']) vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  localStorage.setItem('bpmf-progress', JSON.stringify(saved));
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
test('國小舊版備份不能進入幼稚園取代確認',async()=>{
  await open(); await choose(national);
  const confirm=document.querySelector('[data-testid=restore-confirm]');
  console.log('foreign confirm visible',!!confirm);
  expect(confirm).toBeNull();
  expect(document.body.textContent).toContain('沒有匯入');
  expect(JSON.parse(localStorage.getItem('bpmf-progress')!)).toEqual(saved);
});
test('明示其他 App 的空備份也拒絕',()=>{
  expect(()=>deserializeProgress(JSON.stringify({...emptyProgress(),backupApp:'chinesewords'}))).toThrow();
});
test('新備份明示來源且可完整匯回',()=>{
  const exportText=serializeProgress(saved);
  expect(JSON.parse(exportText).backupApp).toBe('bpmf');
  expect(deserializeProgress(exportText)).toEqual(saved);
});
test('既有無標記幼稚園備份與舊未知課號仍可讀',()=>{
  const old={...saved,quizStars:{...saved.quizStars,'old-course':[2]}};
  expect(deserializeProgress(JSON.stringify(old))).toEqual(old);
});
test.each(['chars','quizStars','storyRead','quizMistakes'])('rejects elementary-only old file identified by %s',(field)=>{
  const id='kangxuan-g2-b-l03';
  const date='2026-01-01T00:00:00Z';
  const fields: Record<string,unknown>={
    chars:{[id]:{'一':{learnedAt:date,lastPracticedAt:date,writeCount:1,mistakes:0}}},
    quizStars:{[id]:[1]},storyRead:{[id]:true},
    quizMistakes:[{lessonId:id,quizIndex:0,itemIndex:0,chose:'一',at:date}],
  };
  expect(()=>deserializeProgress(JSON.stringify({...emptyProgress(),[field]:fields[field]}))).toThrow();
});
test('old mixed known kindergarten + orphaned elementary entries stays readable',()=>{
  const old={...saved,quizStars:{...saved.quizStars,'nani-g2-a-l01':[2]}};
  expect(deserializeProgress(JSON.stringify(old))).toEqual(old);
});
test('legacy empty without identity still imports in original format',()=>{
  expect(deserializeProgress(JSON.stringify(emptyProgress()))).toEqual(emptyProgress());
});
test('wrong marked app is denied even with a kindergarten lesson and invalid null marker denied',()=>{
  expect(()=>deserializeProgress(JSON.stringify({...saved,backupApp:'chinesewords'}))).toThrow();
  expect(()=>deserializeProgress(JSON.stringify({...saved,backupApp:null}))).toThrow();
});
test.each(['k1-01','k1b-03'])('rejects documented legacy national lesson %s in unmarked foreign backup',(id)=>{
  expect(()=>deserializeProgress(JSON.stringify({...emptyProgress(),quizStars:{[id]:[3]}}))).toThrow();
});
