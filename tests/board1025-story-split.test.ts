import { describe, expect, it } from 'vitest';
import { goodBreakAfter, splitRows } from '../src/story/pages';

const row = (n: number) => Array.from({ length: n }, (_, i) => ({ top: i * 60, bottom: i * 60 + 50 }));

describe('看板 #1025 故事分段不切詞', () => {
  it('分段往回停在標點後／詞尾', () => {
    // 一段放 3 列（room 175），第 3 列尾切詞（good=false），應退到第 2 列尾
    const parts = splitRows(row(6), 175, [true, true, false, true, true, true]);
    expect(parts[0].height).toBe(110);
  });
  it('負控：切詞句子的好切點判定', () => {
    const chars = [...'米米覺得無聊，'];
    const ends = new Set([1, 3, 5, 6]); // 米米/覺得/無聊/，
    const good = goodBreakAfter(chars, ends);
    expect(good[3]).toBe(true);   // 覺得｜無聊 詞尾可切
    expect(good[4]).toBe(false);  // 無｜聊 切詞不可
    expect(good[6]).toBe(true);   // 標點後可切
  });
});
