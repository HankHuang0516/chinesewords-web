import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';

vi.mock('../src/media/shared-media', () => ({ loadLessonMedia: vi.fn().mockResolvedValue(undefined) }));
const id = 'k1-01';
const valid = () => JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8'));
afterEach(() => vi.unstubAllGlobals());

async function loader(first: unknown) {
  vi.resetModules();
  let count = 0;
  const fetcher = vi.fn(async (url: string) => {
    if (url.endsWith('/'+id+'.json')) return new Response(JSON.stringify(++count === 1 ? first : valid()), { status: 200 });
    if (url.includes('quiz-bank-222-')) return new Response('{}', { status: 200 });
    throw new Error('unexpected fixture URL');
  });
  vi.stubGlobal('fetch', fetcher);
  return { ...(await import('../src/data/load')), count: () => count };
}

test('完整課程在同一路徑共用成功快取', async () => {
  const { loadLesson, count } = await loader(valid());
  const result = await loadLesson(id);
  expect(result.id).toBe(id);
  expect(await loadLesson(id)).toBe(result);
  expect(count()).toBe(1);
});

test.each([
  ['缺title', (d: any) => { delete d.title; }],
  ['缺groups', (d: any) => { delete d.groups; }],
  ['null group', (d: any) => { d.groups[0] = null; }],
  ['非字串站點', (d: any) => { d.groups[0][0] = {}; }],
  ['缺chars', (d: any) => { delete d.chars; }],
  ['null char', (d: any) => { d.chars[0] = null; }],
  ['缺quizzes', (d: any) => { delete d.quizzes; }],
  ['缺story', (d: any) => { delete d.story; }],
  ['缺words', (d: any) => { delete d.chars[0].words; }],
  ['缺ruby', (d: any) => { delete d.quizzes[0].items[0].ruby; }],
])('正確id但%s的課程回應應拒絕且可恢復', async (_name, damage) => {
  const broken = valid(); damage(broken);
  const { loadLesson, count } = await loader(broken);
  await expect(loadLesson(id)).rejects.toThrow();
  const recovered = await loadLesson(id);
  expect(recovered.id).toBe(id);
  expect(recovered.groups).toEqual(valid().groups);
  expect(count()).toBe(2);
});
