import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
const id = 'bpmf-01';
const valid = () => JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8'));
afterEach(() => vi.unstubAllGlobals());
async function loader(first: unknown) {
  vi.resetModules();
  const correct = valid();
  const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(first), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify(correct), { status: 200 }));
  vi.stubGlobal('fetch', fetcher);
  return { ...(await import('../src/data/load')), fetcher, correct };
}
test('現行十課每個地圖測驗都有題目且正解是實際空格',async () => {
  vi.resetModules();
  vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(readFileSync(`public/content/${url.split('/').pop()}`, 'utf8'))));
  const {loadLesson} = await import('../src/data/load');
  const files = readdirSync('public/content').filter(f => /^bpmf-\d+\.json$/.test(f));
  expect(files).toHaveLength(10);
  let items = 0;
  for (const f of files) {
    const lesson = await loadLesson(f.replace('.json',''));
    expect(lesson.quizzes).toHaveLength(lesson.groups.length);
    for (const q of lesson.quizzes) {
      expect(q.items.length).toBeGreaterThan(0);
      for (const i of q.items) {
        expect(i.ruby[i.blank].c).toBe(i.answer);
        expect(i.options).toContain(i.answer);
        items++;
      }
    }
  }
  expect(items).toBe(58);
});
test.each([
  ['少一個地圖測驗', (d:any)=>{d.quizzes=[];}],
  ['多出一個測驗', (d:any)=>{d.quizzes.push(structuredClone(d.quizzes[0]));}],
  ['測驗沒有任何題目', (d:any)=>{d.quizzes[0].items=[];}],
  ['空格超出題目', (d:any)=>{d.quizzes[0].items[0].blank=1;}],
  ['空格為負數', (d:any)=>{d.quizzes[0].items[0].blank=-1;}],
  ['空格是字串', (d:any)=>{d.quizzes[0].items[0].blank='0';}],
  ['空格非整數', (d:any)=>{d.quizzes[0].items[0].blank=0.5;}],
  ['題目沒有字', (d:any)=>{d.quizzes[0].items[0].ruby=[];}],
  ['空格內容與正解不一致', (d:any)=>{d.quizzes[0].items[0].ruby[0].c='ㄆ';}],
])('200回應%s不得永久卡關，重進可恢復',async (_name,damage)=>{
  const broken=valid();damage(broken);
  const {loadLesson,fetcher,correct}=await loader(broken);
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  expect(await loadLesson(id)).toEqual(correct);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
