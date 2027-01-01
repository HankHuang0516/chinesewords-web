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

test('十個課卡身份各自對應真實教材，正常索引仍可快取', async () => {
  const { loadIndex, fetcher } = await loader(index);
  const loaded = await loadIndex();
  const entries = loaded.grades.flatMap(g => g.terms.flatMap(t => t.lessons));
  expect(entries).toHaveLength(10);
  expect(new Set(entries.map(l => l.id)).size).toBe(entries.length);
  for (const entry of entries) {
    const lesson = JSON.parse(readFileSync(`public/content/${entry.id}.json`, 'utf8'));
    expect(lesson.id).toBe(entry.id);
  }
  expect(await loadIndex()).toEqual(index);
  expect(fetcher).toHaveBeenCalledTimes(1);
});

test.each([undefined, null, {}, 42, [], '', '   ', 'bpmf 01'])(
  '索引課卡 id=%j 不可進快取，重新載入要恢復',
  async value => {
    const bad = structuredClone(index);
    bad.grades[0].terms[0].lessons[0].id = value;
    const { loadIndex, fetcher } = await loader(bad);
    await expect(loadIndex()).rejects.toThrow('INDEX_RESPONSE_INVALID');
    expect(await loadIndex()).toEqual(index);
    expect(await loadIndex()).toEqual(index);
    expect(fetcher).toHaveBeenCalledTimes(2);
  },
);

test('索引兩個不同課卡不可使用同一課號（避免第二關開成第一關）', async () => {
  const bad = structuredClone(index);
  const entries = bad.grades[0].terms[0].lessons;
  entries[1].id = entries[0].id;
  const { loadIndex, fetcher } = await loader(bad);
  await expect(loadIndex()).rejects.toThrow('INDEX_RESPONSE_INVALID');
  expect(await loadIndex()).toEqual(index);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
