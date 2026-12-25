// 看板 #1013：南一四年級補題＋不自然句重寫的檢查與負控。
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
// @ts-expect-error 純 JS 檢查器
import { checkNaniG4Quiz } from '../scripts/check-nani-g4-quiz.mjs';

const lessons = readdirSync('public/content')
  .filter((f) => /^nani-g4-[ab]-l\d+\.json$/.test(f)).sort()
  .map((f) => JSON.parse(readFileSync(`public/content/${f}`, 'utf8')));

const char = (ch: string, word: string) => ({
  char: ch, mainWord: [word], moreWords: [], textbookWords: [word], words: [{ w: word }],
});
const lesson = (id: string, sentence: string, answer: string, word: string, options: string[]) => ({
  id,
  chars: [char(answer, word)],
  quizzes: [{ items: Array.from({ length: 5 }, () => ({ sentence, blank: sentence.indexOf(answer), answer, options })) }],
});

describe('board1013 南一四年級小測驗', () => {
  it('24 課通過：每回≥5、生字全考得到、句型/句尾9字無 3 課重複、無多答案', () => {
    expect(lessons).toHaveLength(24);
    expect(checkNaniG4Quiz(lessons)).toEqual([]);
  });

  it('負控：同一句型出現在 3 課 FAIL', () => {
    const mk = (id: string, word: string, answer: string) =>
      lesson(id, `妹妹學會${word}以後，回家就說給奶奶聽`, answer, word, [answer, '甲', '乙', '丙']);
    const errors = checkNaniG4Quiz([mk('a', '困難', '困'), mk('b', '餐桌', '餐'), mk('c', '煙火', '煙')]);
    expect(errors.some((e: string) => e.includes('同一句型'))).toBe(true);
  });

  it('負控：句尾 9 字一樣出現在 3 課 FAIL', () => {
    const mk = (id: string, head: string, word: string, answer: string) =>
      lesson(id, `${head}${word}，回家就說給奶奶聽`, answer, word, [answer, '甲', '乙', '丙']);
    const errors = checkNaniG4Quiz([
      mk('a', '妹妹學會', '困難', '困'), mk('b', '弟弟看見', '餐桌', '餐'), mk('c', '哥哥買了', '煙火', '煙'),
    ]);
    expect(errors.some((e: string) => e.includes('句尾 9 字'))).toBe(true);
  });

  it('負控：多答案（換選項組成已知詞）FAIL', () => {
    const l = lesson('a', '這朵花的花瓣是粉紅色的', '瓣', '花瓣', ['瓣', '束', '甲', '乙']);
    l.chars.push(char('束', '花束'));
    const errors = checkNaniG4Quiz([l]);
    expect(errors.some((e: string) => e.includes('多答案'))).toBe(true);
  });
});
