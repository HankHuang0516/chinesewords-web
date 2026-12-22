// 看板 #817 後續：37 句圖像記憶口訣都要有錄音（以前用裝置內建的聲音念，注音會念錯）。
// 改口訣文字卻沒重做錄音、檔案不在、檔頭錯，都會失敗。
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const read = (file: string) => readFileSync(join(process.cwd(), file));
it('37 句口訣逐句對得到錄音檔', () => {
  const { files } = JSON.parse(read('public/voice/bpmf/index.json').toString()) as { files: Record<string, string> };
  const rows = JSON.parse(read('src/data/bpmf-image-memory.json').toString()) as { slogan: string }[];
  expect(rows).toHaveLength(37);
  const bad = rows.filter(({ slogan }) => {
    const path = files[slogan] && join('public/voice', files[slogan]);
    if (!path || !existsSync(join(process.cwd(), path))) return true;
    const bytes = read(path);
    return !['ID3'].includes(bytes.subarray(0, 3).toString('latin1')) || bytes.length < 20000;
  }).map(row => row.slogan);
  expect(bad).toEqual([]);
  expect(new Set(rows.map(row => files[row.slogan])).size).toBe(37);
});
