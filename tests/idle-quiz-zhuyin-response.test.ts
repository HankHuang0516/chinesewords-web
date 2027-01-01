import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';

const id = 'bpmf-01';
const valid = () => JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8'));
afterEach(() => vi.unstubAllGlobals());

async function fixture(first: unknown) {
  vi.resetModules();
  const correct = valid();
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify(first), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify(correct), { status: 200 }));
  vi.stubGlobal('fetch', fetcher);
  return { ...(await import('../src/data/load')), fetcher, correct };
}

test('合法的空注音、null 與字串注音保留並快取', async () => {
  const good = valid();
  const item = good.quizzes[0].items[0];
  expect(item.ruby[0].z).toBeNull();
  expect(good.chars[0].zhuyin).toBe('');
  good.chars[1].zhuyin = 'ㄆ';
  good.quizzes[0].items[1].ruby[0].z = 'ㄆ';
  const { loadLesson, fetcher } = await fixture(good);
  expect(await loadLesson(id)).toEqual(good);
  expect(await loadLesson(id)).toEqual(good);
  expect(fetcher).toHaveBeenCalledTimes(1);
});

test.each([
  ['測驗題注音物件', (d: any) => { d.quizzes[0].items[0].ruby[0].z = {}; }],
  ['測驗題注音數字', (d: any) => { d.quizzes[0].items[0].ruby[0].z = 42; }],
  ['字卡備援注音物件', (d: any) => { d.chars[1].zhuyin = {}; }],
  ['字卡備援注音數字', (d: any) => { d.chars[1].zhuyin = 42; }],
] as const)('%s 不進教材快取，正確回應可重新載入', async (_name, damage) => {
  const broken = valid();
  damage(broken);
  const { loadLesson, fetcher, correct } = await fixture(broken);
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  expect(await loadLesson(id)).toEqual(correct);
  expect(await loadLesson(id)).toEqual(correct);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
