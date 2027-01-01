import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

const id = 'bpmf-01';
const fixture = () => JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8'));
afterEach(() => vi.unstubAllGlobals());
async function loader(first: unknown) {
  vi.resetModules();
  const correct = fixture();
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify(first), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify(correct), { status: 200 }));
  vi.stubGlobal('fetch', fetcher);
  return { ...(await import('../src/data/load')), fetcher, correct };
}
test('十課58題真實選項都是相異的單一注音符號，含答案', async () => {
  vi.resetModules();
  vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(readFileSync(`public/content/${url.split('/').pop()}`, 'utf8'))));
  const { loadLesson } = await import('../src/data/load');
  let items = 0;
  for (const file of readdirSync('public/content').filter(f => /^bpmf-\d+\.json$/.test(f))) {
    const lesson = await loadLesson(file.replace('.json',''));
    for (const quiz of lesson.quizzes) for (const item of quiz.items) {
      expect(item.options.length).toBeGreaterThanOrEqual(2);
      expect(new Set(item.options).size).toBe(item.options.length);
      expect(item.options.every(c => /^[ㄅ-ㄩ]$/.test(c))).toBe(true);
      expect(item.options).toContain(item.answer);
      items++;
    }
  }
  expect(items).toBe(58);
});
test.each([
  ['invisible answer', (q: any) => {q.options[q.options.indexOf(q.answer)] = ''; q.answer = ''; q.ruby[q.blank].c = '';}],
  ['blank distractor', (q: any) => {q.options[q.options.findIndex((c:string) => c!==q.answer)] = '';}],
  ['non-BPMF distractor', (q: any) => {q.options[q.options.findIndex((c:string) => c!==q.answer)] = 'X';}],
  ['multiple symbols', (q: any) => {q.options[q.options.findIndex((c:string) => c!==q.answer)] = 'ㄅㄆ';}],
  ['duplicate answer', (q: any) => {q.options[q.options.findIndex((c:string) => c!==q.answer)] = q.answer;}],
  ['one choice', (q: any) => {q.options = [q.answer];}],
])('聽音題 %s 不得進快取，下一次恢復正常選項', async (_name, damage) => {
  const bad = fixture(); damage(bad.quizzes[0].items[0]);
  const { loadLesson, fetcher, correct } = await loader(bad);
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  expect(await loadLesson(id)).toEqual(correct);
  expect(await loadLesson(id)).toEqual(correct);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
