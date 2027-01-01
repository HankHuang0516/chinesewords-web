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

test('十課37個實際注音符號，非空且各課無重複，正常載入', async () => {
  vi.resetModules();
  vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(readFileSync(`public/content/${url.split('/').pop()}`, 'utf8'))));
  const { loadLesson } = await import('../src/data/load');
  const symbols: string[] = [];
  for (const file of readdirSync('public/content').filter(f => /^bpmf-\d+\.json$/.test(f))) {
    const lesson = await loadLesson(file.replace('.json', ''));
    expect(lesson.groups.flat()).toEqual(lesson.chars.map(c => c.char));
    expect(lesson.chars.length).toBeGreaterThan(0);
    symbols.push(...lesson.groups.flat());
  }
  expect(symbols).toHaveLength(37);
  expect(new Set(symbols).size).toBe(37);
});

test.each([
  ['empty lesson', (d: any) => { d.groups = []; d.chars = []; d.quizzes = []; }],
  ['duplicate symbol', (d: any) => { d.groups[0][1] = d.groups[0][0]; d.chars[1] = structuredClone(d.chars[0]); }],
  ['empty symbol', (d: any) => { d.groups[0][0] = ''; d.chars[0].char = ''; }],
  ['unsupported symbol', (d: any) => { d.groups[0][0] = 'X'; d.chars[0].char = 'X'; }],
  ['multiple symbols', (d: any) => { d.groups[0][0] = 'ㄅㄆ'; d.chars[0].char = 'ㄅㄆ'; }],
])('配對一致但 %s 的注音課不能入快取；下一次恢復', async (_name, damage) => {
  const broken = fixture(); damage(broken);
  const { loadLesson, fetcher, correct } = await loader(broken);
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  expect(await loadLesson(id)).toEqual(correct);
  expect(await loadLesson(id)).toEqual(correct);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
