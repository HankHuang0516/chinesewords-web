import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import rows from '../src/data/bpmf-image-memory.json';

const lesson = (id: string) => JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8'));
afterEach(() => vi.unstubAllGlobals());

test('十關教材的符號與獨立圖像記憶教材課號及順序一致', async () => {
  vi.resetModules();
  const files = readdirSync('public/content').filter(f => /^bpmf-\d+\.json$/.test(f));
  vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(readFileSync(`public/content/${url.split('/').pop()}`, 'utf8'))));
  const { loadLesson } = await import('../src/data/load');
  for (const f of files) {
    const id = f.replace('.json', '');
    expect((await loadLesson(id)).groups.flat()).toEqual(rows.filter(r => r.level === id).map(r => r.symbol));
  }
});
test.each([
  ['第一關收到全份第二關教材但 id 被改回第一關', 'bpmf-01', 'bpmf-02'],
  ['第十關收到全份第一關教材但 id 被改回第十關', 'bpmf-10', 'bpmf-01'],
  ['第二關收到同樣四個符號的第三關教材但 id 被改回第二關', 'bpmf-02', 'bpmf-03'],
])('%s 應拒讀、不快取，重進可恢復', async (_, id, incorrect) => {
  vi.resetModules();
  const bad = { ...lesson(incorrect), id };
  const good = lesson(id);
  const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(bad), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify(good), { status: 200 }));
  vi.stubGlobal('fetch', fetcher);
  const { loadLesson } = await import('../src/data/load');
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  expect(await loadLesson(id)).toEqual(good);
  expect(fetcher).toHaveBeenCalledTimes(2);
});

test.each([
  ['同關合法符號少一個但題組與卡片同步省略', (bad: any) => {
    const omitted = bad.groups[0].pop();
    bad.chars.pop();
    bad.quizzes[0].afterChars = [...bad.groups[0]];
    bad.quizzes[0].items = bad.quizzes[0].items.filter((q: any) => q.answer !== omitted);
    for (const item of bad.quizzes[0].items) item.options = item.options.filter((x: string) => x !== omitted);
  }],
  ['同關合法符號順序調換且所有對應同步', (bad: any) => {
    bad.groups[0].reverse();
    bad.chars.reverse();
    bad.quizzes[0].afterChars = [...bad.groups[0]];
  }],
])('%s 應拒讀、不快取', async (_, change) => {
  vi.resetModules();
  const id = 'bpmf-01', bad = lesson(id), good = lesson(id);
  change(bad);
  const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(bad), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify(good), { status: 200 }));
  vi.stubGlobal('fetch', fetcher);
  const { loadLesson } = await import('../src/data/load');
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  expect(await loadLesson(id)).toEqual(good);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
