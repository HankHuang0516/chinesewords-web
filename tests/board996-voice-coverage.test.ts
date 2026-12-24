// 看板 #996：全站配音入口對帳。B（已錄未接）必須為 0；
// 總數＝A＋B＋C＋D，未解釋 0。負控：故意把已錄文字從索引拿掉，分類必須抓到 B。
import { describe, expect, it } from 'vitest';
// @ts-expect-error 純 JS 腳本，無型別宣告
import { classifyEntrances, loadCoverage } from '../scripts/voice-coverage.mjs';

describe('board996 voice coverage', () => {
  it('全站入口對帳：B=0、未解釋 0', () => {
    const { counts, total, lessonIds } = loadCoverage('.');
    expect(lessonIds.length).toBeGreaterThan(0);
    expect(counts.A + counts.B + counts.C + counts.D).toBe(total);
    expect(counts.B).toBe(0);
    // 「們」字卡/詞卡/測驗提示「我們」都已接錄音，不走裝置 TTS
    const { detail } = loadCoverage('.');
    const men = [...detail.A, ...detail.B, ...detail.C, ...detail.D]
      .filter((r: { text: string }) => r.text === '我們的們' || r.text === '我們');
    expect(men.length).toBeGreaterThan(0);
    expect(detail.B.filter((r: { text: string }) => r.text.includes('們'))).toEqual([]);
  });

  it('負控：已錄但索引沒接上會被抓成 B（舊錯資料失敗）', () => {
    const rows = [
      { scope: 'k1-05', kind: 'quiz-clue', text: '我們', ctx: '我們比一比' },
      { scope: 'k1-03', kind: 'char', text: '我們的們', ctx: '們' },
      { scope: 'k1-03', kind: 'quizbank', text: '沒錄過的題幹', ctx: '' },
    ];
    const indexes = { common: {}, 'k1-03': { '我們的們': 'k1-03/x.mp3' }, 'k1-05': {} };
    const recorded = new Set(['我們', '我們的們']);
    const { counts } = classifyEntrances(rows, indexes, recorded, new Set());
    expect(counts).toEqual({ A: 1, B: 1, C: 1, D: 0 });
  });
});
