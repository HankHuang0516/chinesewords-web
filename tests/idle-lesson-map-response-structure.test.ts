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

test('完整課程在同一路徑共用成功快取', async () => {
  const { loadLesson, fetcher, correct } = await loader(valid());
  expect(await loadLesson(id)).toEqual(correct);
  expect(await loadLesson(id)).toEqual(correct);
  expect(fetcher).toHaveBeenCalledTimes(1);
});

test.each([
  ['缺title', (d: any) => { delete d.title; }],
  ['缺groups', (d: any) => { delete d.groups; }],
  ['null group', (d: any) => { d.groups[0] = null; }],
  ['非字串站點', (d: any) => { d.groups[0][0] = {}; }],
  ['缺chars', (d: any) => { delete d.chars; }],
  ['null char', (d: any) => { d.chars[0] = null; }],
  ['缺quizzes', (d: any) => { delete d.quizzes; }],
])('正確id但%s的課程回應應拒絕且可恢復', async (_name, damage) => {
  const broken = valid();
  damage(broken);
  const { loadLesson, fetcher, correct } = await loader(broken);
  await expect(loadLesson(id)).rejects.toThrow();
  expect(await loadLesson(id)).toEqual(correct);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
