import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// 看板卡1546：康軒二上未開放、測驗/故事圖還沒生出來，正式站一進小測驗
// 就 Missing shared media entry 整頁空白。Art/ScreenBg 必須先確認圖在
// 打包清單與共用清單裡，才可以呼叫 artMediaUrl；不在就顯示佔位。
const src = readFileSync(join(__dirname, '..', 'src/art/Art.tsx'), 'utf8');

describe('看板卡1546 缺圖不當頁', () => {
  it('ArtImage 與 ScreenBg 都先檢查 ready 才取網址', () => {
    expect(src).toContain("import { artMediaUrl, hasMedia }");
    expect(src.match(/const ready = hasArt\(id\) && hasMedia\(`art\/\$\{id\}\.webp`\);/g)).toHaveLength(2);
    expect(src.match(/const src = ready \? artMediaUrl\(`art\/\$\{id\}\.webp`\) : '';/g)).toHaveLength(2);
    expect(src).not.toContain("const src = artMediaUrl(`art/${id}.webp`);");
  });
  it('缺圖顯示佔位而不是拋錯', () => {
    expect(src).toContain('if (!shown && (missing || !ready))');
    expect(src).toContain('插圖準備中');
  });
});
