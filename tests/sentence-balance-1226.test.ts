import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { rubyGroups } from '../src/components/Ruby';
import { balanceRows } from '../src/story/balance';
import { wordLengths } from '../src/story/segment.mjs';
import { buildSentenceWords } from '../scripts/gen-story-words.mjs';

const sentences = readdirSync('public/content').filter((f) => /\d\d\.json$/.test(f))
  .flatMap((f) => (JSON.parse(readFileSync(`public/content/${f}`, 'utf8')).chars ?? []) as { sentences?: { text: string; ruby: { c: string; z: string | null }[] }[] }[])
  .flatMap((c) => c.sentences ?? []);

describe('拼句換行', () => {
  it('全部句子、一行放 4～13 個字：最多多一行、最後一行不只一個字、每行不超過寬度', () => {
    expect(sentences.length).toBeGreaterThan(5000);
    for (const { text, ruby } of sentences) {
      const groups = rubyGroups(ruby, true);
      const widths = groups.map((g) => g.length);
      const none = groups.map(() => false);
      for (let room = 4; room <= 13; room++) {
        const rows = balanceRows(widths, 0, room, none);
        let at = 0;
        const lines = rows.map((n) => groups.slice(at, (at += n)));
        for (const line of lines) expect(line.flat().length, text).toBeLessThanOrEqual(room);
        if (lines.length > 1 && groups.length > lines.length) expect(lines[lines.length - 1].length, `${text}（一行 ${room} 字）`).toBeGreaterThan(1);
      }
    }
  });

  it('一行放 5 個字的手機、9 個字的平板：詞不拆成兩行（目前只有 4 句放不下）', () => {
    const words = new Set(JSON.parse(readFileSync('src/story/sentence-words.json', 'utf8')) as string[]);
    for (const [room, most] of [[5, 6], [9, 0]]) {
      const split: string[] = [];
      for (const { ruby } of sentences) {
        const groups = rubyGroups(ruby, true);
        const wordOf = wordLengths(ruby.map((it) => it.c), words).flatMap((n: number, word: number) => Array<number>(n).fill(word));
        let at = 0;
        const wordAt = groups.map((g) => { const word = wordOf[at + Math.max(0, g.findIndex((it) => it.z !== null))]; at += g.length; return word; });
        const marks = groups.map((g) => g.filter((it) => it.z === null).length * 0.6);
        const rows = balanceRows(groups.map((g, i) => g.filter((it) => it.z !== null).length + marks[i]), 0, room, wordAt.map((word, i) => word === wordAt[i + 1]), marks.map((m) => Math.min(m, 0.5)));
        let end = 0;
        const cut = rows.slice(0, -1).some((n) => { end += n; return wordAt[end - 1] === wordAt[end]; });
        if (cut) { let from = 0; split.push(rows.map((n) => groups.slice(from, (from += n)).flat().map((it) => it.c).join('')).join('／')); }
      }
      expect(split.length, split.join('\n')).toBeLessThanOrEqual(most);
    }
  });

  it('詞表跟著句子更新（改了句子請跑 node scripts/gen-story-words.mjs）', () => {
    const list = JSON.parse(readFileSync('src/story/sentence-words.json', 'utf8')) as string[];
    for (const word of ['時候', '門口', '校門口', '天空']) expect(list).toContain(word);
    const missing = buildSentenceWords(false).filter((w: string) => !list.some((x) => x.includes(w)));
    expect(missing.length, missing.join('、')).toBeLessThan(45);
  });

  it('兩行差不多長；多一行就不用拆詞時多一行；行尾的標點可以伸出去', () => {
    expect(balanceRows(Array(13).fill(1), 0, 12, Array(13).fill(false))).toEqual([6, 7]);
    const joined = [true, false, true, false, true, false];
    expect(balanceRows([1, 1, 1, 1, 1, 1], 0, 4, joined)).toEqual([2, 4]);
    // 三個兩字詞、一行 3 個字：兩行會拆開中間那個詞，用三行
    expect(balanceRows([1, 1, 1, 1, 1, 1], 0, 3, joined)).toEqual([2, 2, 2]);
    // 「放學的時候，我在校門口等媽媽」：逗號伸出去，第一行放得下五個字
    expect(balanceRows([1, 1, 1, 1, 1.6, 1, 1, 1, 1, 1, 1, 1, 1], 0, 5, [true, false, false, true, false, false, false, true, true, false, false, true, false], [0, 0, 0, 0, 0.1 + 0.5, 0, 0, 0, 0, 0, 0, 0, 0])).toEqual([5, 5, 3]);
    expect(balanceRows([1, 1, 1], 0, 9, [false, false, false])).toEqual([3]);
  });

  it('只差字距就放得下時收字距，不拆詞（360 寬「隊伍排得／整整齊齊的。」）', () => {
    const [widths, joined, hang] = [[59.4, 59.4, 59.4, 51.4, 59.4, 59.4, 59.4, 59.4, 86.8], [true, false, true, false, true, true, true, false, false], [0, 0, 0, 0, 0, 0, 0, 0, 20]];
    expect(balanceRows(widths, 1.92, 304, joined, hang, 5, 6)).toEqual([4, 5]);
    // 有的手機字寬會進位成整數，一樣放得下
    expect(balanceRows(widths.map(Math.ceil), 1.92, 304, joined, hang, 5, 6)).toEqual([4, 5]);
    // 差太多就照原本的排法
    expect(balanceRows(widths, 1.92, 280, joined, hang, 5, 6)).toEqual(balanceRows(widths, 0, 280, joined, hang));
  });
});
