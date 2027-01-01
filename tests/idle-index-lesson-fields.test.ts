import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';

const index = JSON.parse(readFileSync('public/content/index.json', 'utf8'));
afterEach(() => vi.unstubAllGlobals());

async function loader(first: unknown) {
  vi.resetModules();
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify(first), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify(index), { status: 200 }));
  vi.stubGlobal('fetch', fetcher);
  return { ...(await import('../src/data/load')), fetcher };
}

test('正常課卡的課名及符號字串可載入並共用快取', async () => {
  const { loadIndex, fetcher } = await loader(index);
  expect(await loadIndex()).toEqual(index);
  expect(await loadIndex()).toEqual(index);
  expect(fetcher).toHaveBeenCalledTimes(1);
});

const badFields = ['chars', 'title'].flatMap(field =>
  [undefined, null, {}, 1, []].map(value => [field, value] as const));

test.each(badFields)('索引課卡 %s=%j 不得白屏或污染快取', async (field, value) => {
  const bad = structuredClone(index);
  bad.grades[0].terms[0].lessons[0][field] = value;
  const { loadIndex, fetcher } = await loader(bad);
  await expect(loadIndex()).rejects.toThrow('INDEX_RESPONSE_INVALID');
  expect(await loadIndex()).toEqual(index);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
