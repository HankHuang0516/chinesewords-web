import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { quizBankChoices } from '../src/data/quiz-bank';
vi.mock('../src/media/shared-media', () => ({ loadLessonMedia: vi.fn().mockResolvedValue(undefined) }));
const id = 'hanlin-g4-b-l01';
const correct = () => JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8'));
afterEach(() => vi.unstubAllGlobals());
async function fixture(first: unknown) {
  vi.resetModules();
  const good = correct();
  let requests=0;
  const fetcher=vi.fn(async(url:string)=>{
    if(url.endsWith(`/${id}.json`)) return new Response(JSON.stringify(++requests===1?first:good),{status:200});
    if(url.includes('quiz-bank-222-'))return new Response('{}',{status:200});
    throw new Error('unexpected fixture URL');
  });
  vi.stubGlobal('fetch',fetcher);
  return {...(await import('../src/data/load')),requests:()=>requests,good};
}
test('合法原題庫（含無選項聽寫）保留並快取一次',async()=>{
  const {loadLesson,requests,good}=await fixture(correct());
  const lesson=await loadLesson(id);
  expect(lesson.quizBank).toEqual(good.quizBank);
  const dictation=lesson.quizBank!.find(q=>q.options.length===0);
  expect(dictation).toBeDefined();
  expect(quizBankChoices(lesson,dictation!)).toContain(dictation!.answer);
  expect(await loadLesson(id)).toBe(lesson);
  expect(requests()).toBe(1);
});
test.each(['absent','empty'])('原題庫%s可正常載入其餘關卡',async(kind)=>{
  const d=correct();
  if(kind==='absent')delete d.quizBank;else d.quizBank=[];
  const {loadLesson,requests}=await fixture(d);
  const lesson=await loadLesson(id);
  expect(lesson.quizBank).toEqual([]);
  expect(lesson.chars.length).toBeGreaterThan(0);
  expect(await loadLesson(id)).toBe(lesson);
  expect(requests()).toBe(1);
});
test.each([
  ['根值null',(d:any)=>{d.quizBank=null;}],
  ['根值字串',(d:any)=>{d.quizBank='broken';}],
  ['null題',(d:any)=>{d.quizBank[0]=null;}],
  ['缺題號',(d:any)=>{delete d.quizBank[0].id;d.quizBank[0].options=[];}],
  ['缺題型',(d:any)=>{delete d.quizBank[0].type;}],
  ['缺題幹',(d:any)=>{delete d.quizBank[0].stem;}],
  ['聽寫缺答案',(d:any)=>{delete d.quizBank[0].answer;d.quizBank[0].options=[];}],
  ['注音null列',(d:any)=>{d.quizBank[0].ruby=[null];}],
  ['缺選項',(d:any)=>{delete d.quizBank[0].options;}],
  ['非字串選項',(d:any)=>{d.quizBank[0].options.push({});}],
  ['沒有正解',(d:any)=>{d.quizBank[0].options=['錯'];}],
])('原題庫HTTP200%s不得進快取且重新進課恢復',async(_name,damage)=>{
  const d=correct();damage(d);
  const {loadLesson,requests,good}=await fixture(d);
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  const recovered=await loadLesson(id);
  expect(recovered.quizBank).toEqual(good.quizBank);
  expect(requests()).toBe(2);
});
