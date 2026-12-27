import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
const id = 'bpmf-01';
const valid = () => JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8'));
afterEach(() => vi.unstubAllGlobals());
async function fixture(first: unknown) {
  vi.resetModules();
  const correct = valid();
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify(first), {status: 200}))
    .mockResolvedValueOnce(new Response(JSON.stringify(correct), {status: 200}));
  vi.stubGlobal('fetch', fetcher);
  return { ...(await import('../src/data/load')), fetcher, correct };
}
test('合法空拼詞拼句的注音教材保留且快取一次', async () => {
  const data = valid();
  expect(data.chars[0].words).toEqual([]);
  expect(data.chars[0].sentences).toEqual([]);
  const {loadLesson,fetcher} = await fixture(data);
  expect(await loadLesson(id)).toEqual(data);
  expect(await loadLesson(id)).toEqual(data);
  expect(fetcher).toHaveBeenCalledTimes(1);
});
test.each([
  ['缺words', (d:any)=>{delete d.chars[0].words;}],
  ['null words', (d:any)=>{d.chars[0].words=null;}],
  ['非陣列words', (d:any)=>{d.chars[0].words={};}],
  ['缺sentences', (d:any)=>{delete d.chars[0].sentences;}],
  ['null sentences', (d:any)=>{d.chars[0].sentences=null;}],
  ['非陣列sentences', (d:any)=>{d.chars[0].sentences={};}],
])('生字卡%s回應不進快取且再次載入成功', async (_name,damage) => {
  const data=valid(); damage(data);
  const {loadLesson,fetcher,correct}=await fixture(data);
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  expect(await loadLesson(id)).toEqual(correct);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
