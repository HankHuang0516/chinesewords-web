import { afterEach, expect, test, vi } from 'vitest';
import { applyScore, createSession, nextRound } from '../src/exam-review/review';
import { deserializeProgress, serializeProgress } from '../src/progress/backup';
import { emptyProgress, loadProgress, saveProgress } from '../src/progress/progress';

const KEY = 'chinesewords-progress';
const LEGACY = 'chinesewords-exam-review-session';
const initial = () => createSession('kangxuan', 1, '上', 'custom', {from: 0, to: 0},
  [{char:'一', lessonId:'k1-00', lesson:0}], 42, [0]);
const completed = () => nextRound(applyScore(initial(),'一',100));
afterEach(() => vi.unstubAllGlobals());

test('完成考卷保留首次分數及所有欄位，舊備份仍可讀', () => {
  const session = completed();
  expect(session.finished).toBe(true);
  const backup = deserializeProgress(serializeProgress({...emptyProgress(),examSession:session}));
  expect(backup.examSession).toEqual(session);
  expect(backup.examSession?.records['一'].first).toBe(100);
  expect(deserializeProgress('{"version":1}').examSession).toBeUndefined();
});

test('拒絕損壞的總複習欄位而非匯入空考卷', () => {
  const s = initial();
  const malformed = [
    {...s,queue:['不存在']}, {...s,cursor:2}, {...s,round:0},
    {...s,grade:7}, {...s,exam:['custom']}, {...s,range:{from:4,to:0}},
    {...s,records:{'一':{...s.records['一'],best:101}}},
    {...s,records:{'一':{...s.records['一'],lessonId:''}}},
    {...s,lessons:['0']},
  ];
  for(const invalid of malformed) expect(() => deserializeProgress(JSON.stringify({version:1,examSession:invalid}))).toThrow('INVALID_PROGRESS_BACKUP');
});

test('舊 key 刪除遭拒，新版明確清除仍不可復活舊考卷', () => {
  const old = completed();
  const store = new Map([[KEY,JSON.stringify({version:1})],[LEGACY,JSON.stringify(old)]]);
  vi.stubGlobal('localStorage',{
    getItem:(key:string)=>store.get(key)??null,
    setItem:(key:string,value:string)=>{store.set(key,value);},
    removeItem:()=>{throw new Error('test removal denied');},
  });
  expect(loadProgress().examSession).toEqual(old);
  expect(saveProgress({...emptyProgress(),examSession:null})).toBe(true);
  expect(JSON.parse(store.get(LEGACY)!)).toEqual(old);
  expect(loadProgress().examSession).toBeNull();
  expect(saveProgress({...loadProgress(),totalSeconds:60})).toBe(true);
  expect(loadProgress().examSession).toBeNull();
});

test('舊 key 單獨讀取遭拒不應遺失一般進度', () => {
  vi.stubGlobal('localStorage',{
    getItem:(key:string)=>{
      if(key===LEGACY)throw new Error('test legacy read denied');
      return JSON.stringify({version:1,quizStars:{'k1-00':[3,2]}});
    },
  });
  expect(loadProgress().quizStars).toEqual({'k1-00':[3,2]});
});
