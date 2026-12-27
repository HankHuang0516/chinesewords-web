import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
vi.mock('../src/media/shared-media', () => ({ loadLessonMedia: vi.fn().mockResolvedValue(undefined) }));
const id = 'k1-01';
const valid = () => JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8'));
afterEach(() => vi.unstubAllGlobals());
async function fixture(first: unknown) {
  vi.resetModules();
  const correct=valid();
  let count=0;
  const fetcher=vi.fn(async (url:string)=>{
    if(url.endsWith(`/${id}.json`)) return new Response(JSON.stringify(++count===1?first:correct),{status:200});
    if(url.includes('quiz-bank-222-')) return new Response('{}',{status:200});
    throw new Error('unexpected fixture URL');
  });
  vi.stubGlobal('fetch',fetcher);
  return {...(await import('../src/data/load')),requests:()=>count,correct};
}
test('正確小測驗的空格與選項完整，快取只載一次',async()=>{
  const {loadLesson,requests,correct}=await fixture(valid());
  const lesson=await loadLesson(id);
  expect(lesson.quizzes[0].items[0].answer).toBe(correct.quizzes[0].items[0].answer);
  expect(await loadLesson(id)).toBe(lesson);
  expect(requests()).toBe(1);
});
test('合法無小測驗的課仍可載入並使用其餘關卡',async()=>{
  const data=valid(); data.quizzes=[];
  const {loadLesson,requests}=await fixture(data);
  const lesson=await loadLesson(id);
  expect(lesson.quizzes).toEqual([]);
  expect(lesson.chars.length).toBeGreaterThan(0);
  expect(await loadLesson(id)).toBe(lesson);
  expect(requests()).toBe(1);
});
test.each([
 ['缺空格位置',(q:any)=>{delete q.blank;}],
 ['空格位置為負',(q:any)=>{q.blank=-1;}],
 ['空格位置超界',(q:any)=>{q.blank=q.ruby.length;}],
 ['小數空格位置',(q:any)=>{q.blank=0.5;}],
 ['字串空格位置',(q:any)=>{q.blank=String(q.blank);}],
 ['缺答案',(q:any)=>{delete q.answer;}],
 ['答案與空格文字不同',(q:any)=>{q.answer=q.options.find((c:string)=>c!==q.ruby[q.blank].c);}],
 ['缺選項',(q:any)=>{delete q.options;}],
 ['非陣列選項',(q:any)=>{q.options={};}],
 ['空選項',(q:any)=>{q.options=[];}],
 ['選項缺正解',(q:any)=>{q.options=q.options.filter((c:string)=>c!==q.answer);}],
 ['選項不是字串',(q:any)=>{q.options.push(null);}],
])('小測驗HTTP200%s不入快取，重新進課恢復',async(_name,damage)=>{
  const d=valid();damage(d.quizzes[0].items[0]);
  const {loadLesson,requests,correct}=await fixture(d);
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  const recovered=await loadLesson(id);
  expect(recovered.quizzes[0].items[0].answer).toBe(correct.quizzes[0].items[0].answer);
  expect(requests()).toBe(2);
});
