// 看板卡 1571：共用定稿資料「原檔＋每冊一檔」讀時合併。
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SHARED_DATA_FILES, loadSharedJson, mergeSharedData } from '../scripts/shared-data.mjs';

describe('共用資料每冊一檔', () => {
  it('沒有 .d 檔時，合併結果跟原檔一模一樣（九檔）', () => {
    for (const f of SHARED_DATA_FILES) {
      expect(loadSharedJson(f), f).toEqual(JSON.parse(readFileSync(f, 'utf8')));
    }
  });

  it('兩冊寫同一個字不同筆畫數：擋下來並寫出兩個檔名', () => {
    const root = mkdtempSync(join(tmpdir(), 'shared1571-'));
    mkdirSync(join(root, 'data/stroke-fixes.d'), { recursive: true });
    writeFileSync(join(root, 'data/stroke-fixes.json'), JSON.stringify({ counts: {} }));
    writeFileSync(join(root, 'data/stroke-fixes.d/kangxuan-g6-a.json'), JSON.stringify({ counts: { 5: '充' } }));
    writeFileSync(join(root, 'data/stroke-fixes.d/kangxuan-g6-b.json'), JSON.stringify({ counts: { 6: '充' } }));
    expect(() => loadSharedJson('data/stroke-fixes.json', root))
      .toThrow(/kangxuan-g6-a\.json.*kangxuan-g6-b\.json|kangxuan-g6-b\.json.*kangxuan-g6-a\.json/);
  });

  it('不同冊寫不同字/詞：合起來；同值不衝突', () => {
    const merged = mergeSharedData(
      { counts: { 13: '道' }, dictionary: ['一下'] },
      { counts: { 13: '道', 5: '充' }, dictionary: ['一下', '一些'] },
      'a.json', 'b.json');
    expect(merged.counts).toEqual({ 13: '道', 5: '充' });
    expect(merged.dictionary).toEqual(['一下', '一些']);
  });

  it('同一個詞兩檔寫不同注音：報錯列兩檔', () => {
    expect(() => mergeSharedData({ 一切: 'ㄧ.ㄑㄧㄝˋ' }, { 一切: 'ㄧ.ㄑㄧㄝ' }, 'x.d/a.json', 'x.d/b.json'))
      .toThrow(/x\.d\/a\.json.*x\.d\/b\.json/);
  });
});
