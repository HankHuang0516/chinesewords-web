import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';

const id = 'bpmf-01';
const valid = () => JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8'));
afterEach(() => vi.unstubAllGlobals());
async function loader(first: unknown) {
  vi.resetModules();
  const correct = valid();
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify(first), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify(correct), { status: 200 }));
  vi.stubGlobal('fetch', fetcher);
  return { ...(await import('../src/data/load')), fetcher, correct };
}
test('完整測驗教材只需載入一次', async () => {
  const {loadLesson, fetcher, correct} = await loader(valid());
  expect(await loadLesson(id)).toEqual(correct);
  expect(await loadLesson(id)).toEqual(correct);
  expect(fetcher).toHaveBeenCalledTimes(1);
});
test.each([
  ['null quiz', (d:any)=>{d.quizzes[0]=null;}],
  ['缺items', (d:any)=>{delete d.quizzes[0].items;}],
  ['null item', (d:any)=>{d.quizzes[0].items[0]=null;}],
  ['缺ruby', (d:any)=>{delete d.quizzes[0].items[0].ruby;}],
  ['null ruby', (d:any)=>{d.quizzes[0].items[0].ruby[0]=null;}],
  ['缺options', (d:any)=>{delete d.quizzes[0].items[0].options;}],
  ['非字串選項', (d:any)=>{d.quizzes[0].items[0].options.push({});}],
  ['沒有正解選項', (d:any)=>{const i=d.quizzes[0].items[0];i.options=i.options.filter((c:string)=>c!==i.answer);}],
])('小測驗%s的200回應不進快取，下一次可恢復',async (_name,damage)=>{
  const broken=valid();damage(broken);
  const {loadLesson,fetcher,correct}=await loader(broken);
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  expect(await loadLesson(id)).toEqual(correct);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
