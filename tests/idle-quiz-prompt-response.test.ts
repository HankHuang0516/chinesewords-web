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

test('正式十課58道聽音題都有非空朗讀提示，可載入並快取', async () => {
  vi.resetModules();
  vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(readFileSync(`public/content/${url.split('/').pop()}`, 'utf8'))));
  const { loadLesson } = await import('../src/data/load');
  let count = 0;
  for (const file of readdirSync('public/content').filter(f => /^bpmf-\d+\.json$/.test(f))) {
    const lesson = await loadLesson(file.replace('.json',''));
    for (const quiz of lesson.quizzes) for (const item of quiz.items) {
      expect(typeof item.say).toBe('string');
      expect(item.say?.trim()).not.toBe('');
      count++;
    }
  }
  expect(count).toBe(58);
});

test.each([undefined, null, {}, 42, [], '', '  '])('聽音題 say=%j 不得進快取或卡住語音，重進恢復', async value => {
  const bad = valid();
  bad.quizzes[0].items[0].say = value;
  const { loadLesson, fetcher, correct } = await fixture(bad);
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  expect(await loadLesson(id)).toEqual(correct);
  expect(await loadLesson(id)).toEqual(correct);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
