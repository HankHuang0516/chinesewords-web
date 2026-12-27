import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';

const fixture = (id: string) => JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8'));
afterEach(() => { vi.unstubAllGlobals(); });

async function loader(first: unknown) {
  vi.resetModules();
  const correct = fixture('bpmf-01');
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify(first), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify(correct), { status: 200 }));
  vi.stubGlobal('fetch', fetcher);
  return { ...(await import('../src/data/load')), fetcher, correct };
}

test('正確課程回應正常載入且同路徑共用快取', async () => {
  const { loadLesson, fetcher, correct } = await loader(fixture('bpmf-01'));
  expect(await loadLesson('bpmf-01')).toEqual(correct);
  expect(await loadLesson('bpmf-01')).toEqual(correct);
  expect(fetcher).toHaveBeenCalledTimes(1);
});

test('HTTP 200 回傳另一課，必須拒絕且下一次進課可重新載入正確課', async () => {
  const { loadLesson, fetcher, correct } = await loader(fixture('bpmf-02'));
  await expect(loadLesson('bpmf-01')).rejects.toThrow();
  expect(await loadLesson('bpmf-01')).toEqual(correct);
  expect(fetcher).toHaveBeenCalledTimes(2);
});

test('HTTP 200 回傳 null，不能留下無法恢復的快取', async () => {
  const { loadLesson, fetcher, correct } = await loader(null);
  await expect(loadLesson('bpmf-01')).rejects.toThrow();
  expect(await loadLesson('bpmf-01')).toEqual(correct);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
