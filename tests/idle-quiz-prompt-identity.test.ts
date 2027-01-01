import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

const id = 'bpmf-01';
const fixture = () => JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8'));
afterEach(() => vi.unstubAllGlobals());
async function loader(bad: unknown) {
  vi.resetModules();
  const correct = fixture();
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify(bad), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify(correct), { status: 200 }));
  vi.stubGlobal('fetch', fetcher);
  return { ...(await import('../src/data/load')), fetcher, correct };
}
test('十課58題朗讀與插圖對應同組答案的代表詞', async () => {
  vi.resetModules();
  vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(readFileSync(`public/content/${url.split('/').pop()}`, 'utf8'))));
  const { loadLesson } = await import('../src/data/load');
  let count = 0;
  for (const f of readdirSync('public/content').filter(f => /^bpmf-\d+\.json$/.test(f))) {
    const lesson = await loadLesson(f.replace('.json', ''));
    for (const [i, quiz] of lesson.quizzes.entries()) for (const item of quiz.items) {
      expect(lesson.groups[i]).toContain(item.answer);
      const card = lesson.chars.find(c => c.char === item.answer)!;
      expect(item.say).toBe(card.say);
      expect(item.art).toBe(card.say.replace(/\[\[[^\]]*\]\]/g,''));
      count++;
    }
  }
  expect(count).toBe(58);
});
test.each([
  ['wrong recording and word', (d: any) => { d.quizzes[0].items[0].say = d.chars[1].say; }],
  ['wrong illustration', (d: any) => { d.quizzes[0].items[0].art = '蘋果'; }],
  ['wrong recording token only', (d: any) => { d.quizzes[0].items[0].say = '[[audio/bpmf/sym-p.mp3]]爸爸'; }],
  ['answer not in current lesson', (d: any) => {
    const q=d.quizzes[0].items[0];
    q.answer='ㄉ';q.options[0]='ㄉ';q.ruby[q.blank].c='ㄉ';q.say='[[audio/bpmf/sym-d.mp3]]大象';q.art='大象';
  }],
])('聽音題 %s 不得出題並污染快取，下一次恢復', async (_name, damage) => {
  const bad=fixture(); damage(bad);
  const {loadLesson,fetcher,correct}=await loader(bad);
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  expect(await loadLesson(id)).toEqual(correct);
  expect(await loadLesson(id)).toEqual(correct);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
