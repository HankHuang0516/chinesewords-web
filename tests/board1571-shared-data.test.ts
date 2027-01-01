// 看板卡 1571：共用定稿資料「原檔＋每冊一檔」讀時合併。
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SHARED_DATA_FILES, loadSharedJson, mergeSharedData } from '../scripts/shared-data.mjs';

describe('共用資料每冊一檔', () => {
  it('沒有 .d 檔時，合併結果跟原檔一模一樣（九檔）', () => {
    // 隔離根目錄只放九個原檔、不放任何 .d 檔，才是本案的前提；
    // 直接讀 repo 會把各冊 .d 條目合進來（看板卡 1550 首個 .d 檔即如此），
    // 合併結果本來就該比原檔多 .d 的條目，不能拿來跟原檔比相等。
    const root = mkdtempSync(join(tmpdir(), 'shared1571-nod-'));
    for (const f of SHARED_DATA_FILES) {
      mkdirSync(join(root, dirname(f)), { recursive: true });
      writeFileSync(join(root, f), readFileSync(f, 'utf8'));
      expect(loadSharedJson(f, root), f).toEqual(JSON.parse(readFileSync(f, 'utf8')));
    }
  });

  it('repo 實際檔案：合併結果＝原檔＋各冊 .d 檔逐檔合併（九檔）', () => {
    for (const f of SHARED_DATA_FILES) {
      let expected = JSON.parse(readFileSync(f, 'utf8'));
      const dir = join(dirname(f), `${basename(f, '.json')}.d`);
      if (existsSync(dir)) {
        for (const name of readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
          expected = mergeSharedData(expected, JSON.parse(readFileSync(join(dir, name), 'utf8')), f, join(dir, name));
        }
      }
      expect(loadSharedJson(f), f).toEqual(expected);
    }
    // 看板卡 1550：康軒四上 6 條只放 .d、不重複進原檔，合併後要在。
    const overrides = loadSharedJson('data/ruby-word-overrides.json') as Record<string, string>;
    const main = JSON.parse(readFileSync('data/ruby-word-overrides.json', 'utf8')) as Record<string, string>;
    const g4a = JSON.parse(readFileSync('data/ruby-word-overrides.d/kangxuan-g4-a.json', 'utf8')) as Record<string, string>;
    expect(Object.keys(g4a)).toHaveLength(6);
    for (const [word, ruby] of Object.entries(g4a)) {
      expect(main[word], word).toBeUndefined();
      expect(overrides[word], word).toBe(ruby);
    }
    // 總數照實際 .d 檔算（四上 6 條＋三上肚子／落下 2 條…），不寫死冊數，
    // 之後每冊新增 .d 條目不用改這支測試；同詞重複或衝突由上面逐檔合併擋。
    const extra = new Set<string>();
    for (const name of readdirSync('data/ruby-word-overrides.d').filter((n) => n.endsWith('.json')).sort()) {
      for (const word of Object.keys(JSON.parse(readFileSync(join('data/ruby-word-overrides.d', name), 'utf8')))) {
        if (!(word in main)) extra.add(word);
      }
    }
    expect(Object.keys(overrides)).toHaveLength(Object.keys(main).length + extra.size);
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
