import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { optionConflicts, unambiguousOthers, wordZhuyin } from '../src/data/picture-quiz';

const read = (path: string) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const rows = read('src/data/bpmf-image-memory.json');

describe('看板 #770 ㄚ鴨子ㄧㄚ＋測驗選項衝突', () => {
  it('37 符號例詞完整注音逐字齊且含目標符號，未解釋 0', () => {
    expect(rows).toHaveLength(37);
    for (const r of rows) {
      expect(r.wordZhuyin, `${r.symbol} ${r.word}`).toHaveLength([...r.word].length);
      expect(r.wordZhuyin.some((z: string) => z.includes(r.symbol)), `${r.symbol} ${r.word} ${r.wordZhuyin}`).toBe(true);
    }
  });

  it('鴨子完整注音是ㄧㄚ ˙ㄗ，口訣明示ㄧㄚ不只標ㄚ', () => {
    const duck = rows.find((r: { symbol: string }) => r.symbol === 'ㄚ');
    expect(duck.word).toBe('鴨子');
    expect(duck.wordZhuyin).toEqual(['ㄧㄚ', '˙ㄗ']);
    expect(duck.slogan).toContain('ㄧㄚ');
    expect(wordZhuyin('鴨子')).toEqual(['ㄧㄚ', '˙ㄗ']);
  });

  it('全部 lesson quiz 無第二選項出現在例詞完整注音裡', () => {
    let items = 0;
    for (let level = 1; level <= 10; level++) {
      const lesson = read(`public/content/bpmf-${String(level).padStart(2, '0')}.json`);
      for (const quiz of lesson.quizzes) for (const item of quiz.items) {
        items++;
        const zhuyin = wordZhuyin(item.art).join('');
        expect(item.options).toContain(item.answer);
        for (const option of item.options) {
          if (option !== item.answer) expect(zhuyin.includes(option), `${lesson.id} ${item.art} ${zhuyin} 選項${option}`).toBe(false);
        }
      }
    }
    expect(items).toBe(58);
  });

  it('全部圖卡測驗目標的干擾選項無衝突（大象不再與鴨同題）', () => {
    expect(optionConflicts('ㄚ', '鴨子', 'ㄉ', '大象')).toBe(true);
    expect(optionConflicts('ㄚ', '鴨子', 'ㄧ', '衣服')).toBe(true);
    for (let level = 1; level <= 10; level++) {
      const lesson = read(`public/content/bpmf-${String(level).padStart(2, '0')}.json`);
      for (const target of lesson.chars) {
        for (const other of unambiguousOthers(lesson.chars, target)) {
          expect(optionConflicts(target.char, target.word, other.char, other.word)).toBe(false);
        }
      }
    }
    const lesson2 = read('public/content/bpmf-02.json');
    const duck = lesson2.chars.find((c: { char: string }) => c.char === 'ㄚ');
    expect(unambiguousOthers(lesson2.chars, duck).map((c: { char: string }) => c.char)).toEqual(['ㄊ']);
  });
});
