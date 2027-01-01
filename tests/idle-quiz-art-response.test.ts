import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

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

test('十課58道聽音題的真實插圖描述可載入', async () => {
  vi.resetModules();
  vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(readFileSync(`public/content/${url.split('/').pop()}`, 'utf8'))));
  const { loadLesson } = await import('../src/data/load');
  let count = 0;
  for (const file of readdirSync('public/content').filter(f => /^bpmf-\d+\.json$/.test(f))) {
    const lesson = await loadLesson(file.replace('.json',''));
    for (const quiz of lesson.quizzes) for (const item of quiz.items) {
      expect(typeof item.art).toBe('string');
      count++;
    }
  }
  expect(count).toBe(58);
});

test.each([['empty', ''], ['null', null], ['absent', undefined]])('沒有插圖的聽音題 (%s) 保留聽音按鈕及快取', async (_name, value) => {
  const audioOnly = valid();
  if (value === undefined) delete audioOnly.quizzes[0].items[0].art;
  else audioOnly.quizzes[0].items[0].art = value;
  const { loadLesson, fetcher } = await loader(audioOnly);
  expect(await loadLesson(id)).toEqual(audioOnly);
  expect(await loadLesson(id)).toEqual(audioOnly);
  expect(fetcher).toHaveBeenCalledTimes(1);
});

test.each([['empty object', {}], ['array', ['爸爸']], ['object with length', { length: 1 }], ['number', 42], ['boolean', true]])(
  '聽音題插圖描述 %s 錯型不可進快取，重進恢復',
  async (_name, value) => {
    const bad = valid();
    bad.quizzes[0].items[0].art = value;
    const { loadLesson, fetcher, correct } = await loader(bad);
    await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
    expect(await loadLesson(id)).toEqual(correct);
    expect(await loadLesson(id)).toEqual(correct);
    expect(fetcher).toHaveBeenCalledTimes(2);
  },
);
