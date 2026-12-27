import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
const id = 'bpmf-01';
const fixture = () => JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8'));
afterEach(() => vi.unstubAllGlobals());
async function loader(first: unknown) {
  vi.resetModules();
  const correct = fixture();
  const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(first), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify(correct), { status: 200 }));
  vi.stubGlobal('fetch', fetcher);
  return { ...(await import('../src/data/load')), fetcher, correct };
}
test('現行十課所有符號依課程順序出現在地圖且可載入', async () => {
  const files = readdirSync('public/content').filter(f => /^bpmf-\d+\.json$/.test(f));
  expect(files).toHaveLength(10);
  let symbols = 0;
  vi.resetModules();
  vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(readFileSync(`public/content/${url.split('/').pop()}`, 'utf8'))));
  const { loadLesson } = await import('../src/data/load');
  for (const f of files) {
    const lesson = await loadLesson(f.replace('.json', ''));
    expect(lesson.groups.flat()).toEqual(lesson.chars.map(c => c.char));
    expect(lesson.groups.every(g => g.length > 0)).toBe(true);
    symbols += lesson.chars.length;
  }
  expect(symbols).toBe(37);
});
test.each([
  ['第一站指向不存在符號', (d: any) => { d.groups[0][0] = 'ㄦ'; }],
  ['第一站遺漏', (d: any) => { d.groups[0].shift(); }],
  ['第一站重複另一站', (d: any) => { d.groups[0][0] = d.groups[0][1]; }],
  ['第一組空白', (d: any) => { d.groups[0] = []; }],
  ['沒有任何組別', (d: any) => { d.groups = []; }],
  ['多出空白組別', (d: any) => { d.groups.push([]); }],
])('地圖%s不應入快取，重進恢復', async (_name, damage) => {
  const broken = fixture(); damage(broken);
  const { loadLesson, fetcher, correct } = await loader(broken);
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  expect(await loadLesson(id)).toEqual(correct);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
