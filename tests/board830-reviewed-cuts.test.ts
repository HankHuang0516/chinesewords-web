import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { applyCurated, collectOrderingItems, itemSentence, loadCurated, orderSentence, parseStemChunks } from '../scripts/sentence-chunks.mjs';

// 看板 #830：詞庫檢查說「切斷 0 題」，實際還有約 40 題切在詞中間（團／結合作、層／巒疊翠）——檢查和產生用同一份詞庫，等於自己驗自己。
// 改用逐句人工定稿 data/sentence-chunks.json；另外 57 題的題目本來就照正確順序排好，等於直接給答案。
const curated = loadCurated();
const items = readdirSync('public/content').filter((f) => /^(hanlin-g3|hanlin-g4|hanlin-g5|hanlin-g6|nani-g5)-.*\.json$/.test(f))
  .flatMap((f) => collectOrderingItems(JSON.parse(readFileSync(`public/content/${f}`, 'utf8')), f).map((x) => x.item as { stem: string; answer: string; options: string[] }));
const core = (s: string) => s.replace(/[。！？]$/, '');

describe('board830 排句題照人工定稿', () => {
  it('每一題都照定稿，檢查會過', () => {
    expect(items.length).toBe(186);   // 162 題扣掉翰林五 24 題（#834 改成填空式），12/26 加翰林四 48 題
    expect(execFileSync('node', ['scripts/check-sentence-chunks.mjs'], { encoding: 'utf8' })).toContain('not following a reviewed cut: 0');
  }, 30000);

  it('題目打亂、正解剛好一個、錯誤選項不重複也不是別的定稿句', () => {
    for (const it of items) {
      const s = core(itemSentence(it)!);
      expect(parseStemChunks(it.stem)!.join(''), it.stem).not.toBe(s);
      if (!it.options.includes(it.answer) || [...it.answer].length < 5) continue;   // 翰林五選的是單字
      expect(new Set(it.options).size).toBe(it.options.length);
      expect(it.options.filter((o) => core(o) === s)).toHaveLength(1);
      for (const o of it.options) expect(/[，、]。?$/.test(o), o).toBe(false);
    }
  });

  it('標點不會在一塊的開頭；換切法、換選項、沒有定稿都會被抓到', () => {
    for (const c of curated.values()) { expect(c).toHaveLength(3); for (const x of c) expect(x).not.toMatch(/^[，。！？、；：]/); }
    const c = curated.get('我們團結合作完成任務')!;
    expect([...c]).toEqual(['我們', '團結合作', '完成任務']);
    const good = { stem: '把詞語排成正確的句子：我們團／結合作／完成任務', answer: '我們團結合作完成任務。', options: ['a', '我們團結合作完成任務。', 'b', 'c'] };
    applyCurated(good, c);
    expect(good.options[1]).toBe('我們團結合作完成任務。');
    expect(good.options.filter((_, i) => i !== 1)).toEqual(c.wrong.map((o) => orderSentence(c, o, '。')));
    expect(good.stem).not.toContain('我們團／');
    expect(curated.get('這是一句沒有定稿的句子')).toBeUndefined();
  });
});
