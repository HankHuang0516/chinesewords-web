// 12/26 題庫巡檢的收尾：自己寫的句子「副詞＋地＋動詞」，和字典沒有的「揄弄」。
import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import type { Lesson } from '../src/data/types';

const lessons = readdirSync('public/content').filter((f) => /-(?:l)?\d\d\.json$/.test(f))
  .map((f) => JSON.parse(readFileSync(`public/content/${f}`, 'utf8')) as Lesson);
const extra = Object.assign({}, ...['a', 'b'].map((x) => JSON.parse(readFileSync(`public/content/quiz-bank-222-${x}.json`, 'utf8')))) as Record<string, unknown>;

/** 「風輕輕的吹」這種寫法；後面接的是動作才算（「輕輕的雨」「滿滿的笑聲」不算）。 */
const ADVERB = /((?:(\p{Script=Han})\2|.咪咪|不停|不斷|用力|大聲|小聲|認真|仔細|慢慢))的(?=[吹走跑飛跳看訓瞪迎落飄敲擦寫讀問]|下(?!課))/gu;

/** 這一課教的詞就寫成「狠狠的」「靜靜的」（課本詞，《簡編本》也這樣收），例句照詞寫，不算錯。 */
function wrongAdverbs(lesson: Lesson, content: unknown = [lesson, extra[lesson.id]]): string[] {
  const taught = new Set(lesson.chars.flatMap((c) => [...c.words.map((w) => w.w), ...(c.textbookWords ?? [])]));
  const out = new Set<string>();
  const walk = (value: unknown, key = '') => {
    if (Array.isArray(value)) value.forEach((v) => walk(v, key));
    else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) walk(v, k);
    else if (typeof value === 'string' && !['say', 'title', 'theme', 'art', 'pic'].includes(key)) {
      for (const [whole] of value.matchAll(ADVERB)) if (!taught.has(whole)) out.add(value);
    }
  };
  walk(content);
  return [...out];
}

it('自己寫的句子，動作前面用「地」', () => {
  expect(lessons.length).toBeGreaterThan(190);
  expect(lessons.flatMap((l) => wrongAdverbs(l).map((s) => `${l.id} ${s}`))).toEqual([]);
});

it.each([
  ['nani-g3-a-l03', '奶奶總是笑咪咪的迎接我'], ['hanlin-g1-a-l02', '雨不停的下。'], ['nani-g1-b-l05', '風輕輕的吹。'],
])('舊句子會被抓到：%s %s', (id, old) => {
  expect(wrongAdverbs(lessons.find((l) => l.id === id)!, { text: old })).toEqual([old]);
});

it('課本詞本來就寫「狠狠的」「靜靜的」的那幾課，例句照課本詞', () => {
  for (const [id, text] of [['hanlin-g6-a-l02', '教練狠狠的訓了大家一頓'], ['nani-g2-a-l10', '她靜靜的看著月亮。']]) {
    expect(wrongAdverbs(lessons.find((l) => l.id === id)!, { text })).toEqual([]);
  }
});

it('「揄」只教課本的「揶揄」，不用字典沒有的「揄弄」', () => {
  expect(lessons.filter((l) => JSON.stringify(l).includes('揄弄')).map((l) => l.id)).toEqual([]);
  const card = lessons.find((l) => l.id === 'hanlin-g6-a-l06')!.chars.find((c) => c.char === '揄')!;
  expect(card.words.map((w) => w.w)).toEqual(['揶揄', '遭人揶揄']);
  expect(card.sentences[0].text).toBe('別再揶揄同學了，玩笑要適可而止。');
});

it('〈詠鵝〉「曲項向天歌」：字卡、例句、測驗、聽寫都念 ㄑㄩ', () => {
  const lesson = lessons.find((l) => l.id === 'hanlin-g2-a-l12')!;
  const card = lesson.chars.find((c) => c.char === '曲')!;
  expect([card.zhuyin, card.say, card.otherReadings]).toEqual(['ㄑㄩ', '曲，彎曲的曲', [['ㄑㄩˇ', ['歌曲', '曲子']]]]);
  const rubies = [...card.words, ...card.sentences, ...lesson.quizzes.flatMap((q) => q.items).filter((i) => i.answer === '曲')].map((x) => x.ruby.find((r) => r.c === '曲')!.z);
  expect(new Set(rubies)).toEqual(new Set(['ㄑㄩ']));
  const index = JSON.parse(readFileSync('public/voice/hanlin-g2-a-l12/index.json', 'utf8')) as { files: Record<string, string> };
  for (const text of ['彎曲', '曲折', '這條小路曲折難走']) expect(index.files[text], text).toBeTruthy();
});
