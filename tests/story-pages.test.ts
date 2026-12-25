import { describe, expect, it } from 'vitest';
import { isLongStory, rowsOf, splitRows } from '../src/story/pages';

const row = (n: number, height = 50, gap = 10) => Array.from({ length: n }, (_, i) => ({ top: i * (height + gap), bottom: i * (height + gap) + height }));

describe('故事文字分段', () => {
  it('同一列的字合在一起，注音比較高的字撐高那一列', () => {
    expect(rowsOf([{ top: 0, bottom: 50 }, { top: 2, bottom: 40 }, { top: 60, bottom: 120 }, { top: 64, bottom: 110 }]))
      .toEqual([{ top: 0, bottom: 50 }, { top: 60, bottom: 120 }]);
  });
  it('放得下只有一段；放不下就在整列的地方切，加起來一列都不少', () => {
    expect(splitRows(row(3), 1000)).toHaveLength(1);
    const parts = splitRows(row(7), 175);   // 一段最多 3 列；#1003 最後一段只剩一列時挪一列，3/2/2
    expect(parts).toEqual([{ top: 0, height: 170 }, { top: 180, height: 110 }, { top: 300, height: 110 }]);
    expect(splitRows(row(2), 10)).toHaveLength(2);   // 書比一列還矮，還是一次一列，不會卡住
    expect(splitRows([], 100)).toEqual([{ top: 0, height: 0 }]);
  });
  it('24 個字以內照原本的大字', () => {
    expect(isLongStory('左手拍一下，右手拍一下。')).toBe(false);
    expect(isLongStory('字'.repeat(25))).toBe(true);
  });
});
