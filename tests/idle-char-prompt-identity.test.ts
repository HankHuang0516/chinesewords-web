import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

const id = 'bpmf-01';
const fixture = () => JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8'));
const source = JSON.parse(readFileSync('public/audio/bpmf/SOURCE.json','utf8'));
const rows = JSON.parse(readFileSync('src/data/bpmf-image-memory.json','utf8'));
afterEach(() => vi.unstubAllGlobals());

test('37張正式教材卡使用原符號來源與代表詞，載入成功', async () => {
  vi.resetModules();
  vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(readFileSync(`public/content/${url.split('/').pop()}`, 'utf8'))));
  const {loadLesson} = await import('../src/data/load');
  let count = 0;
  for (const f of readdirSync('public/content').filter(f => /^bpmf-\d+\.json$/.test(f))) {
    const lesson = await loadLesson(f.replace('.json',''));
    for(const card of lesson.chars) {
      const audio = source.symbols.find((x: {symbol: string}) => x.symbol === card.char);
      const memory = rows.find((x: {symbol: string}) => x.symbol === card.char);
      expect(card.say).toBe(`[[${audio.file}]]${memory.word}`);
      count++;
    }
  }
  expect(count).toBe(37);
});

test.each([
  ['卡片與小測驗同時換成另一符號的錄音和例詞', '[[audio/bpmf/sym-p.mp3]]蘋果'],
  ['錄音換錯但保留正確的例詞', '[[audio/bpmf/sym-p.mp3]]爸爸'],
  ['例詞換錯但保留正確的錄音', '[[audio/bpmf/sym-b.mp3]]蘋果'],
  ['只有標記沒有可用例詞', '[[audio/bpmf/sym-b.mp3]]'],
  ['缺符號原音標記', '爸爸'],
  ['混入第二個不符的符號原音標記', '[[audio/bpmf/sym-b.mp3]][[audio/bpmf/sym-p.mp3]]爸爸'],
])('同份HTTP200教材內%s時不進關、不快取，修正後能重進', async (_name, say) => {
  vi.resetModules();
  const broken = fixture();
  const correct = fixture();
  broken.chars[0].say = say;
  // Keep all existing quiz-to-card checks satisfied: every question matches
  // the wrong card, including the picture word, so only the source identity
  // can detect the coordinated mismatch.
  for(const quiz of broken.quizzes) for(const item of quiz.items) {
    if(item.answer !== broken.chars[0].char) continue;
    item.say = say;
    item.art = say.replace(/\[\[[^\]]*\]\]/g,'');
  }
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify(broken),{status:200}))
    .mockResolvedValueOnce(new Response(JSON.stringify(correct),{status:200}));
  vi.stubGlobal('fetch',fetcher);
  const {loadLesson} = await import('../src/data/load');
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  expect(await loadLesson(id)).toEqual(correct);
  expect(await loadLesson(id)).toEqual(correct);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
