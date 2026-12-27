import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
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
test('重複相鄰點但仍有方向的中線可載入並快取', async () => {
  const good = valid();
  good.chars[0].hanziWriter.medians[0] = [[100, 400], [100, 400], [100, 600], [100, 600]];
  const { loadLesson, fetcher } = await fixture(good);
  expect(await loadLesson(id)).toEqual(good);
  expect(await loadLesson(id)).toEqual(good);
  expect(fetcher).toHaveBeenCalledTimes(1);
});
test('全部37張真實注音卡均可載入且每筆有方向', async () => {
  vi.resetModules();
  vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(readFileSync('public/content/' + url.split('/').pop(), 'utf8'))));
  const { loadLesson } = await import('../src/data/load');
  let count = 0;
  for (const f of readdirSync('public/content').filter(f => /^bpmf-\d+\.json$/.test(f))) {
    const lesson = await loadLesson(f.replace('.json', ''));
    count += lesson.chars.length;
    for (const char of lesson.chars) for (const median of char.hanziWriter.medians) {
      expect(median.some(([x,y])=> x !== median[0][0] || y !== median[0][1])).toBe(true);
    }
  }
  expect(count).toBe(37);
});
test.each([
  [[[100, 400], [100, 400]]],
  [[[500, 700], [500, 700], [500, 700]]],
])('零長中線不入快取，重新載入恢復', async (points) => {
  const bad = valid(); bad.chars[0].hanziWriter.medians[0] = points;
  const { loadLesson, fetcher, correct } = await fixture(bad);
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  expect(await loadLesson(id)).toEqual(correct);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
