import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { goodBreakAfter, punctBreakAfter, splitRows } from '../src/story/pages';
import { wordLengths } from '../src/story/segment.mjs';

// 看板 #1199：故事字多分成兩個畫面時把詞拆開了
// （翰林三下第 10 課故事第 7 頁「…今天真好｜玩，還…」）。
// 修法：優先在標點後分；一句太長才在詞界分；詞表任一詞跨界就不分；
// 標點不落下一段第一個字。
const words = new Set(JSON.parse(readFileSync('src/story/story-words.json', 'utf8')) as string[]);
const PUNCT = new Set([...'，。！？、；：「」『』（）…—·']);

const endsOf = (chars: string[]) => {
  const ends = new Set<number>();
  let at = -1;
  for (const n of wordLengths(chars, words)) { at += n; ends.add(at); }
  return ends;
};
// 拆詞判定：界線 i|i+1 有詞表裡 2～4 字的詞跨過，或下一個字是標點。
const crosses = (chars: string[], i: number) => {
  for (let s = Math.max(0, i - 2); s <= i; s++) {
    for (let e = i + 1; e < Math.min(chars.length, s + 4); e++) {
      if (e - s + 1 > 1 && words.has(chars.slice(s, e + 1).join(''))) return true;
    }
  }
  return false;
};

describe('看板 #1199 故事分段不拆詞', () => {
  it('「好玩」在詞表裡，「好｜玩」不是好切點', () => {
    expect(words.has('好玩')).toBe(true);
    const chars = [...'笑著說今天真好玩，還想起海裡的鯨魚。'];
    const good = goodBreakAfter(chars, endsOf(chars), words);
    const hao = chars.indexOf('好');
    expect(good[hao]).toBe(false);            // 好｜玩 拆詞
    expect(good[chars.indexOf('天')]).toBe(false); // 天｜真（天真）
    expect(good[chars.indexOf('說')]).toBe(true);  // 說｜今 詞界
    expect(good[chars.indexOf('玩')]).toBe(false); // 玩｜， 標點不能落下一段首字
    expect(good[chars.indexOf('，')]).toBe(true);  // 標點後可分
  });

  it('負控：不給詞表（舊邏輯）「好｜玩」會被當好切點', () => {
    const chars = [...'笑著說今天真好玩，還'];
    const good = goodBreakAfter(chars, endsOf(chars));
    expect(good[chars.indexOf('好')]).toBe(true);
  });

  it('開引號後不分、標點前不分', () => {
    const chars = [...'牠說：「別擔心。」'];
    const good = goodBreakAfter(chars, endsOf(chars), words);
    expect(good[chars.indexOf('「')]).toBe(false);
    expect(good[chars.indexOf('心')]).toBe(false); // 心｜。 
    expect(punctBreakAfter(chars)[chars.indexOf('。')]).toBe(false); // 。｜」 下一字是標點
  });

  it('分段優先停在標點後，一句太長才停詞界', () => {
    const row = (n: number) => Array.from({ length: n }, (_, i) => ({ top: i * 60, bottom: i * 60 + 50 }));
    // 一段放 3 列：第 2 列尾是標點、第 3 列尾是詞界 → 停標點（2 列）
    const punct = splitRows(row(6), 175,
      [true, true, true, true, true, true],
      [false, true, false, false, false, true]);
    expect(punct[0].height).toBe(110);
    // 沒有標點可停（長句）：停最近詞界（第 3 列尾切詞 → 退第 2 列）
    const word = splitRows(row(6), 175,
      [true, true, false, true, true, true],
      [false, false, false, false, false, true]);
    expect(word[0].height).toBe(110);
  });
});

// 全故事檢查：每一頁照正式站量到的列寬／段高模型跑分段。
// 模型（2026-12-27 正式站 BUILD 5fcaa0c6f 實量，hanlin-g3-b-l10 第 7 頁）：
// 360×640 每列約 3 字、一段 4 列；390×700 每列約 4 字、一段 5 列；
// 768×1024 每列約 3 字、一段 6 列。列的排法跟畫面一樣以詞為單位換行、
// 標點貼著前字（寬度算半字）。真實版面另由 e2e/story-split-words.spec.ts 實走。
const SIZES = [
  { width: 360, perRow: 3, rowsPerPart: 4 },
  { width: 390, perRow: 4, rowsPerPart: 5 },
  { width: 768, perRow: 3, rowsPerPart: 6 },
] as const;

function rowsOfText(chars: string[], perRow: number) {
  const groups: [number, number][] = [];
  let at = 0;
  for (const n of wordLengths(chars, words)) { groups.push([at, at + n - 1]); at += n; }
  // 跟畫面一樣：收尾標點貼著前一個詞、開引號貼著後一個詞，不自己一組換行。
  for (let i = groups.length - 1; i > 0; i--) {
    const [a, b] = groups[i];
    if (a === b && PUNCT.has(chars[a]) && !'「『（'.includes(chars[a])) {
      groups[i - 1][1] = b; groups.splice(i, 1);
    }
  }
  for (let i = 0; i < groups.length - 1; i++) {
    const [a, b] = groups[i];
    if (a === b && '「『（'.includes(chars[a])) {
      groups[i + 1][0] = a; groups.splice(i, 1); i -= 1;
    }
  }
  const rows: { start: number; end: number; top: number; bottom: number }[] = [];
  let cur: [number, number][] = [];
  let width = 0;
  const groupWidth = ([a, b]: [number, number]) =>
    chars.slice(a, b + 1).reduce((s, c) => s + (PUNCT.has(c) ? 0.5 : 1), 0);
  for (const g of groups) {
    if (cur.length && width + groupWidth(g) > perRow) {
      rows.push({ start: cur[0][0], end: cur[cur.length - 1][1], top: rows.length * 60, bottom: rows.length * 60 + 50 });
      cur = []; width = 0;
    }
    cur.push(g); width += groupWidth(g);
  }
  if (cur.length) rows.push({ start: cur[0][0], end: cur[cur.length - 1][1], top: rows.length * 60, bottom: rows.length * 60 + 50 });
  return rows;
}

function countBadSplits(text: string, perRow: number, rowsPerPart: number, fixed: boolean) {
  const chars = [...text];
  const rows = rowsOfText(chars, perRow);
  const goodChar = goodBreakAfter(chars, endsOf(chars), fixed ? words : undefined);
  const punctChar = punctBreakAfter(chars);
  const good = rows.map((r) => goodChar[r.end]);
  const punct = rows.map((r) => punctChar[r.end]);
  const parts = splitRows(rows, rowsPerPart * 60 - 10, good, fixed ? punct : undefined);
  // 每段的最後一列 → 字界線
  const bad: string[] = [];
  let seen = 0;
  for (const part of parts.slice(0, -1)) {
    const rowCount = Math.round((part.height + 10) / 60);
    const endChar = rows[seen + rowCount - 1].end;
    seen += rowCount;
    if (crosses(chars, endChar) || PUNCT.has(chars[endChar + 1] ?? '')) {
      bad.push(`${chars.slice(Math.max(0, endChar - 3), endChar + 1).join('')}｜${chars.slice(endChar + 1, endChar + 5).join('')}`);
    }
  }
  return bad;
}

describe('看板 #1199 全部故事分段檢查（360／390／768）', () => {
  const pages: { id: string; page: number; text: string }[] = [];
  for (const file of readdirSync('public/content').filter((f) => /-(?:l)?\d\d\.json$/.test(f))) {
    const lesson = JSON.parse(readFileSync(`public/content/${file}`, 'utf8'));
    (lesson.story?.pages ?? []).forEach((p: { ruby: { c: string }[] }, i: number) =>
      pages.push({ id: lesson.id, page: i + 1, text: p.ruby.map((r) => r.c).join('') }));
  }

  it('故事頁全數有跑到', () => {
    expect(pages.length).toBeGreaterThan(1500);
  });

  for (const { width, perRow, rowsPerPart } of SIZES) {
    it(`${width} 寬：全部 ${pages.length} 頁分段拆詞 0 處（舊邏輯對照組 > 0）`, () => {
      const badNew: string[] = [];
      let badOld = 0;
      for (const p of pages) {
        for (const b of countBadSplits(p.text, perRow, rowsPerPart, true)) badNew.push(`${p.id} 第${p.page}頁 ${b}`);
        badOld += countBadSplits(p.text, perRow, rowsPerPart, false).length;
      }
      expect(badNew).toEqual([]);
      expect(badOld).toBeGreaterThan(0);
    });
  }

  it('翰林三下第 10 課第 7 頁三種寬都不拆詞（768 舊邏輯會拆「今天｜真」）', () => {
    const text = '小王子豎起大拇指，笑著說今天真好玩，還想起海裡的鯨魚。';
    for (const { perRow, rowsPerPart } of SIZES) {
      expect(countBadSplits(text, perRow, rowsPerPart, true)).toEqual([]);
    }
    expect(countBadSplits(text, 3, 6, false).length).toBeGreaterThan(0);
  });
});
