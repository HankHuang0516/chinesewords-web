// 看板 #558：部署快檢 --quick 五尺寸平行會讓瀏覽器 target crash（exit 3），
// 跑不完就沒有擋點筆數。鎖住同時最多 2 個尺寸，且尺寸清單不被刪減。
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const audit = readFileSync(new URL('../scripts/audit-overflow.cjs', import.meta.url), 'utf8');

describe('board558 部署快檢有限平行', () => {
  it('同時最多 2 個尺寸，不再五尺寸全平行', () => {
    expect(audit).toContain('const CONCURRENCY = 2;');
    expect(audit).toContain('VIEWPORTS.slice(i, i + CONCURRENCY)');
    expect(audit).not.toContain('i += 5');
  });

  it('--quick 五尺寸與全數三尺寸都保留', () => {
    for (const token of [
      "['p360short', 360, 640]", "['p360', 360, 740]", "['p390', 390, 844]",
      "['p412', 412, 915]", "['ipad', 1024, 768]",
      "['p360', 360, 640]", "['d1280', 1280, 800]",
    ]) expect(audit).toContain(token);
  });
});
