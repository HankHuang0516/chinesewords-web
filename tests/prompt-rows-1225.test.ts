import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Lesson, RubyChar } from '../src/data/types';
import { promptBreaks, promptLines, promptRowSizes, promptWideLines } from '../src/components/promptRows';

// 12/25：手機「兩個＿一起玩」的「玩」自己掉到第二行；長句第二行用逗號開頭。
const chars = (s: string): RubyChar[] => [...s].map((c) => ({ c, z: null }));
const rows = (s: string, blank: number, lines: number) => {
  const at = [0, ...promptBreaks(chars(s), blank, lines), s.length];
  return at.slice(1).map((end, i) => s.slice(at[i], end));
};

describe('小測驗句子換行', () => {
  it('6 個字以內同一行、12 個字以內兩行、更長三行；平板電腦 14 個字起兩行', () => {
    expect([2, 6, 7, 12, 13, 22].map(promptLines)).toEqual([1, 1, 2, 2, 3, 3]);
    expect([13, 14, 22].map(promptWideLines)).toEqual([1, 2, 2]);
    expect(rows('兩個人一起玩', 2, promptLines(6))).toEqual(['兩個人一起玩']);
  });
  it('標點留在前一行；兩行差不多長才在逗號後面換行，不為了逗號把字縮小', () => {
    expect(rows('爺爺老了，走路比較慢', 2, 2)).toEqual(['爺爺老了，', '走路比較慢']);
    expect(rows('小狗跑得很快，我追不上', 1, 2)).toEqual(['小狗跑得很', '快，我追不上']);
  });
  it('字的大小照最寬的一行算，有空格的行分開算', () => {
    expect(promptRowSizes(chars('爺爺老了，走路比較慢'), 2, [5])).toEqual({ withBlank: 3.6, others: 5 });
    expect(promptRowSizes(chars('兩個人一起玩'), 2, [])).toEqual({ withBlank: 5, others: 1 });
  });
  it('全部題目：每一行至少兩個字、標點不在行首、上引號不在行尾、最寬的一行放得下', () => {
    let seen = 0;
    for (const f of readdirSync('public/content').filter((x) => /^(k1b?-\d+|(hanlin|nani)-g\d-[ab]-l\d+)\.json$/.test(x))) {
      const lesson = JSON.parse(readFileSync(`public/content/${f}`, 'utf8')) as Lesson;
      for (const item of lesson.quizzes.flatMap((q) => q.items)) for (const lines of [promptLines(item.ruby.length), promptWideLines(item.ruby.length)]) {
        const breaks = promptBreaks(item.ruby, item.blank, lines);
        const edges = [0, ...breaks, item.ruby.length];
        expect(breaks, item.sentence).toHaveLength(lines - 1);
        for (let i = 1; i < edges.length; i++) expect(edges[i] - edges[i - 1], item.sentence).toBeGreaterThan(1);
        for (const at of breaks) {
          expect(item.ruby[at].c, item.sentence).not.toMatch(/^[，。！？、；：」』）]/);
          expect(item.ruby[at - 1].c, item.sentence).not.toMatch(/^[「『（]/);
        }
        const { withBlank, others } = promptRowSizes(item.ruby, item.blank, breaks);
        expect(Math.max(withBlank + 1, others), item.sentence).toBeLessThanOrEqual(lines === 1 ? 13 : lines === 2 && item.ruby.length > 13 ? 13 : 8);
        seen++;
      }
    }
    expect(seen).toBeGreaterThan(10_000);
  });
});
