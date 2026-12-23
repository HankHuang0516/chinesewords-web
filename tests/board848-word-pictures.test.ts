import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { artHash } from '../src/art/Art';
import { wordPictureArtId, wordPictureSubject } from '../src/art/word-picture';
import wordPictures from '../src/art/word-pictures.json';

const manifest = JSON.parse(readFileSync('docs/art/manifest.json', 'utf8')) as {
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
});
