import { describe, expect, it } from 'vitest';
import { companionLine, elementaryCompanions, lineCatalog } from '../src/speech/companions';
import { REST_AFTER_SECONDS } from '../src/components/RestReminder';

describe('看板 #118 角色台詞與休息提醒', () => {
  it('國小 4 角色台詞目錄齊、每句 ≤24 字、無禁句', () => {
    for (const role of elementaryCompanions) {
      const cats = lineCatalog[role];
      expect(Object.keys(cats).length).toBe(9);
      for (const lines of Object.values(cats)) for (const line of lines ?? []) {
        expect([...line].length).toBeLessThanOrEqual(24);
        expect(line).not.toMatch(/孤單|連續|第.*天|快回來|不要走/);
      }
    }
  });
  it('固定聲音檔案路徑對應角色與類別', () => {
    expect(companionLine('xiaocheng', 0).file).toBe('companions/xiaocheng/01.mp3.b64');
    expect(companionLine('teacher', 4).file).toBe('companions/teacher/05.mp3.b64');
  });
  it('休息門檻 12 分鐘（10-15 分鐘內）', () => {
    expect(REST_AFTER_SECONDS).toBeGreaterThanOrEqual(600);
    expect(REST_AFTER_SECONDS).toBeLessThanOrEqual(900);
  });
});
