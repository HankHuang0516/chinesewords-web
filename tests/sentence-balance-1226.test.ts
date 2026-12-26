import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { rubyGroups } from '../src/components/Ruby';
import { balanceRows } from '../src/story/balance';

const sentences = readdirSync('public/content').filter((f) => /\d\d\.json$/.test(f))
  .flatMap((f) => (JSON.parse(readFileSync(`public/content/${f}`, 'utf8')).chars ?? []) as { sentences?: { text: string; ruby: { c: string; z: string | null }[] }[] }[])
  .flatMap((c) => c.sentences ?? []);

describe('拼句換行', () => {
  it('全部句子、一行放 4～13 個字：行數不變、最後一行不只一個字、每行不超過寬度', () => {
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

  it('兩行差不多長，詞不拆開；以詞換行會多一行、或最後一行只剩一個字時才拆', () => {
    expect(balanceRows(Array(13).fill(1), 0, 12, Array(13).fill(false))).toEqual([6, 7]);
    const joined = [true, false, true, false, true, false];
    expect(balanceRows([1, 1, 1, 1, 1, 1], 0, 4, joined)).toEqual([2, 4]);
    expect(balanceRows([1, 1, 1, 1], 0, 2, [false, true, false, false])).toEqual([2, 2]);
    // 「自由自在玩」一行放四個字：不要剩「玩」一個字在最後一行
    expect(balanceRows([1, 1, 1, 1, 1], 0, 4, [true, true, true, false, false])).toEqual([2, 3]);
    expect(balanceRows([1, 1, 1], 0, 9, [false, false, false])).toEqual([3]);
  });
});
