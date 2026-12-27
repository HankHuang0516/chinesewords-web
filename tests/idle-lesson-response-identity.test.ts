import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';

vi.mock('../src/media/shared-media', () => ({ loadLessonMedia: vi.fn().mockResolvedValue(undefined) }));
const fixture = (id: string) => JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8'));
afterEach(() => { vi.unstubAllGlobals(); });

async function loader(first: unknown) {
  vi.resetModules();
  const correct = fixture('k1-01');
  let requests = 0;
  const fetcher = vi.fn(async (url: string) => {
    if (url.endsWith('/k1-01.json')) {
      const value = ++requests === 1 ? first : correct;
      return new Response(JSON.stringify(value), { status: 200 });
    }
    if (url.includes('quiz-bank-222-')) return new Response('{}', { status: 200 });
    throw new Error('unexpected fixture URL');
  });
  vi.stubGlobal('fetch', fetcher);
  return { ...(await import('../src/data/load')), requests: () => requests, correct };
}

test('國小正確同課教材且重複載入共用快取', async () => {
  const { loadLesson, requests } = await loader(fixture('k1-01'));
  expect((await loadLesson('k1-01')).id).toBe('k1-01');
  expect((await loadLesson('k1-01')).id).toBe('k1-01');
  expect(requests()).toBe(1);
});

test('國小錯課HTTP200拒絕，下一次讀取必須重新抓教材', async () => {
  const { loadLesson, requests } = await loader(fixture('k1-02'));
  await expect(loadLesson('k1-01')).rejects.toThrow();
  expect((await loadLesson('k1-01')).id).toBe('k1-01');
  expect(requests()).toBe(2);
});

test('國小null HTTP200拒絕後不保留壞值，重新進課可恢復', async () => {
  const { loadLesson, requests } = await loader(null);
  await expect(loadLesson('k1-01')).rejects.toThrow();
  expect((await loadLesson('k1-01')).id).toBe('k1-01');
  expect(requests()).toBe(2);
});
