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
          expected = mergeSharedData(expected, JSON.parse(readFileSync(join(dir, name), 'utf8')), f, join(dir, name), true);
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

describe('寫入端 .d 遷移（看板卡 1571）', () => {
  it('save_volume_patch 只寫本冊檔、原檔不動，合併讀回含 patch', async () => {
    const { execFileSync } = await import('node:child_process');
    const root = mkdtempSync(join(tmpdir(), 'shared1571-w-'));
    mkdirSync(join(root, 'data'), { recursive: true });
    writeFileSync(join(root, 'data/word-known.json'), JSON.stringify({ dictionary: ['一下'], read: [] }));
    const code = [
      "import sys; sys.path.insert(0, 'tools')",
      "from shared_data import save_volume_patch, update_content_index_volume, load_shared_json",
      `save_volume_patch('data/word-known.json', 'kangxuan-g4-a', {'read': ['新詞']}, ${JSON.stringify(root)})`,
      `save_volume_patch('data/word-known.json', 'kangxuan-g4-b', {'read': ['另一詞']}, ${JSON.stringify(root)})`,
      `print(load_shared_json('data/word-known.json', ${JSON.stringify(root)}))`,
      `update_content_index_volume('kangxuan-g4-a', [{'id':'kangxuan-g4-a-l01','file':'content/kangxuan-g4-a-l01.json','icon':'x','ready':False}], ${JSON.stringify(root)})`,
    ].join('\n');
    const out = execFileSync('python3', ['-c', code], { encoding: 'utf8' });
    expect(out).toContain('新詞'); expect(out).toContain('另一詞');
    expect(JSON.parse(readFileSync(join(root, 'data/word-known.json'), 'utf8')).read).toEqual([]);
    expect(existsSync(join(root, 'data/word-known.d/kangxuan-g4-a.json'))).toBe(true);
    expect(existsSync(join(root, 'data/content-index.d/kangxuan-g4-a.json'))).toBe(true);
    expect(existsSync(join(root, 'public/content/index.json'))).toBe(false);
  });
  it('寫入端不再整檔寫回共用原檔', () => {
    const writers = ['tools/fix_ruby.py','tools/build_kangxuan_g4.py','tools/build_kangxuan_g4_a.py',
      'tools/build_nani_g4.py','tools/build_hanlin_g1.py','tools/build_lessons.py','tools/build_nani_g6.py',
      'tools/build_kangxuan_g2.py','tools/build_nani_g1.py','tools/build_nani_g2.py',
      'tools/board1001_apply_stories.py','tools/board1023_apply_stories.py','tools/build_stroke_fixes.py',
      'scripts/gen-art-manifest.mjs'];
    for (const f of writers) {
      const t = readFileSync(f, 'utf8');
      expect(t, f).not.toMatch(/json\.dump\((index|books|manifest),/);
      expect(t, f).not.toMatch(/dump\(manifest_path, manifest\)/);
      expect(t, f).not.toMatch(/writeFileSync\(join\(root, 'docs\/art\/manifest\.json'\)/);
    }
    // 冊名對照：各 build 只寫自己冊的 content-index 檔（寫錯冊 regex 抓不到，逐檔斷言）
    const indexWriters: Record<string, string> = {
      'tools/build_kangxuan_g2.py': 'kangxuan-g2', 'tools/build_nani_g1.py': 'nani-g1',
      'tools/build_nani_g2.py': 'nani-g2', 'tools/build_nani_g6.py': 'nani-g6',
      'tools/build_hanlin_g1.py': 'hanlin-g1', 'tools/build_lessons.py': 'kangxuan-g1',
    };
    for (const [f, vol] of Object.entries(indexWriters)) {
      const calls = [...readFileSync(f, 'utf8').matchAll(/update_content_index_volume\('([a-z]+-g\d)/g)].map((m) => m[1]);
      for (const c of calls) expect(c, f).toBe(vol);
    }
    // 康軒二年級逐句圖未齊不進 index：不得把 index_entries 寫進任何冊檔
    expect(readFileSync('tools/build_kangxuan_g2.py', 'utf8')).not.toMatch(/update_content_index_volume\([^)]*index_entries/);
  });
  it('覆寫語意：patch 蓋原檔讀回新值不 throw，兩冊 patch 互衝仍 throw（Node＋Python）', async () => {
    const root = mkdtempSync(join(tmpdir(), 'shared1571-ov-'));
    mkdirSync(join(root, 'docs/source-registry.d'), { recursive: true });
    mkdirSync(join(root, 'data/zhuyin-dict.d'), { recursive: true });
    writeFileSync(join(root, 'docs/source-registry.json'),
      JSON.stringify({ declarations: [{ kind: 'art', book: 'kangxuan-g4', manifestCount: 100 }] }));
    writeFileSync(join(root, 'docs/source-registry.d/kangxuan-g4.json'),
      JSON.stringify({ declarations: [{ kind: 'art', book: 'kangxuan-g4', manifestCount: 120 }] }));
    writeFileSync(join(root, 'data/zhuyin-dict.json'), JSON.stringify({ WD: { 一切: '舊' } }));
    writeFileSync(join(root, 'data/zhuyin-dict.d/ruby-overrides.json'), JSON.stringify({ WD: { 一切: '新' } }));
    expect(loadSharedJson('docs/source-registry.json', root).declarations[0].manifestCount).toBe(120);
    expect(loadSharedJson('data/zhuyin-dict.json', root).WD['一切']).toBe('新');
    // 跨冊 patch 同路徑不同值仍衝突
    writeFileSync(join(root, 'docs/source-registry.d/other.json'),
      JSON.stringify({ declarations: [{ kind: 'art', book: 'kangxuan-g4', manifestCount: 130 }] }));
    expect(() => loadSharedJson('docs/source-registry.json', root)).toThrow(/kangxuan-g4\.json.*other\.json|other\.json.*kangxuan-g4\.json/);
    // Python：save_volume_patch 寫後 load 讀回新值、同冊再寫新值蓋舊值
    const { execFileSync } = await import('node:child_process');
    const root2 = mkdtempSync(join(tmpdir(), 'shared1571-ovpy-'));
    mkdirSync(join(root2, 'docs'), { recursive: true });
    writeFileSync(join(root2, 'docs/source-registry.json'),
      JSON.stringify({ declarations: [{ kind: 'art', book: 'kangxuan-g4', manifestCount: 100 }] }));
    const code = [
      "import sys; sys.path.insert(0, 'tools')",
      "from shared_data import save_volume_patch, load_shared_json",
      `save_volume_patch('docs/source-registry.json','kangxuan-g4',{'declarations':[{'kind':'art','book':'kangxuan-g4','manifestCount':120}]},${JSON.stringify(root2)})`,
      `print(load_shared_json('docs/source-registry.json',${JSON.stringify(root2)})['declarations'][0]['manifestCount'])`,
      `save_volume_patch('docs/source-registry.json','kangxuan-g4',{'declarations':[{'kind':'art','book':'kangxuan-g4','manifestCount':121}]},${JSON.stringify(root2)})`,
      `print(load_shared_json('docs/source-registry.json',${JSON.stringify(root2)})['declarations'][0]['manifestCount'])`,
    ].join('\n');
    expect(execFileSync('python3', ['-c', code], { encoding: 'utf8' }).trim().split('\n')).toEqual(['120', '121']);
  });
});
