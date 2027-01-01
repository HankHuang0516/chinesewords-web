import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { artHash } from '../src/art/Art';
import { wordPictureArtId, wordPictureSubject } from '../src/art/word-picture';
import wordPictures from '../src/art/word-pictures.json';
import { loadSharedJson } from '../scripts/shared-data.mjs';

const manifest = loadSharedJson('docs/art/manifest.json') as {
  entries: { id: string; path: string }[];
};
const manifestIds = new Set(manifest.entries.map(e => e.id));
const pictures = wordPictures as Record<string, string>;

describe('看板 #848 詞→圖對照表', () => {
  it('查得到顯示對應圖、查不到回 undefined（顯示封面）', async () => {
    expect(await wordPictureArtId('一起')).toBe(pictures['一起']);
    expect(await wordPictureArtId('不存在的詞xyz')).toBeUndefined();
    expect(await wordPictureArtId('constructor')).toBeUndefined();
  });

  it('舊「圖說明＝詞」路徑不退化', () => {
    expect(wordPictureSubject('k1-02', '書包', ['書包'])).toBe('書包');
    expect(wordPictureSubject('k1-01', '拍手', ['女孩雙手拍一下'])).toBe('女孩雙手拍一下');
  });

  it('每一筆對照都指向 manifest 存在的圖，錯詞對照會被抓', () => {
    const bad = Object.entries(pictures).filter(([, id]) => !manifestIds.has(id));
    expect(bad).toEqual([]);
  });

  it('新生成圖 id 為 word/<詞 hash> 且檔案（.webp 或 .webp.b64）存在', () => {
    const bad: string[] = [];
    for (const [word, id] of Object.entries(pictures)) {
      if (!id.startsWith('word/')) continue;
      if (id !== `word/${artHash(word)}`) bad.push(`${word} id 與詞 hash 不符`);
      if (!existsSync(`public/art/${id}.webp`) && !existsSync(`public/art/${id}.webp.b64`)) {
        bad.push(`${word} 缺圖檔`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('不同詞不共用同一張圖 id', () => {
    const ids = Object.values(pictures);
    expect(new Set(ids).size).toBe(ids.length);
  });

  // 看板 #872 退回修正：併車掉檔 7 張，圖檔 sha 須對修正分支 e38963d8 驗過版
  it('#872 修正 7 圖 sha256 對驗過版（掉檔舊版會被抓）', () => {
    const expected: Record<string, string> = {
      'word/1rpg1dl': 'd598f5ef3a38b9e9cfb0a10470a2c5f05e6674300f9178e67f5bc78755b78c17', // 徒然
      'word/1kyhroh': 'aeca0cc20fefb86ff47faee0ac4098ece3ba141f172cd068fd65363dc154fdca', // 公車票（#907 換圖：舊圖票缺席，釘新驗過版）
      'word/1laclgr': '03d77d8c855dce5ca62c8905fde171f43cc694882df0b3e4a5bc0aa8e91aca1e', // 薪水
      'word/0wcoekj': 'fcb7b4779a98de5333a9b0132e4b8d6ed81cd16785f4774514353916d5bd164c', // 另計
      'word/0e9lgba': '4017a50c5588dfeb131386bea1030b2a749e92de8bd6778c564748a8114118cc', // 垃圾桶
      'word/1kb3jr9': '3a7752d5944f947b5bd2795bf79647fdb358464a32c3df0a9e4fe1ce209d208d', // 志向
      'word/1vs0skc': '3c9579b1dfe182666d4dd5065cde7a66ea13661db13a258ec645d9225d81d9ca', // 挑燈
    };
    const bad: string[] = [];
    for (const [id, sha] of Object.entries(expected)) {
      const b64 = `public/art/${id}.webp.b64`;
      const data = existsSync(b64)
        ? Buffer.from(readFileSync(b64, 'utf8'), 'base64')
        : readFileSync(`public/art/${id}.webp`);
      const actual = createHash('sha256').update(data).digest('hex');
      if (actual !== sha) bad.push(`${id} sha ${actual} != 驗過版 ${sha}`);
    }
    expect(bad).toEqual([]);
  });
});
