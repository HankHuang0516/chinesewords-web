// 看板 #154：audit-ui 故意違規案例（A–H 每代號至少一個被抓到，證明不是假綠）
// A–G 用 judgeScreen 餵違規量測資料；H 用 CSS 掃描。瀏覽器版自測在 audit-ui.mjs CI 模式跑 fixture。
import { describe, expect, it } from 'vitest';
// @ts-expect-error mjs 無型別宣告檔時以 any 處理
import { compareBaseline, countByCode, fontSizeOk, judgeScreen, radiusOk, scanCssHardcoded, VIOLATION_FIXTURE_CSS } from '../scripts/audit-ui.mjs';

const box = (over: Record<string, unknown>) => ({
  label: 'div', ui: null, x: 0, y: 0, w: 100, h: 50, radius: 20, parent: 'main', bg: 'rgb(255,255,255)', shadow: 'none', ...over,
});

describe('audit-ui 故意違規', () => {
  it('A 字級：11px 與表外 17px 被抓，表內通過', () => {
    expect(fontSizeOk(11, 390, false)).toBe(false);
    expect(fontSizeOk(17, 390, false)).toBe(false);
    expect(fontSizeOk(16, 390, false)).toBe(true);
    expect(fontSizeOk(24, 1280, false)).toBe(true);
    expect(fontSizeOk(64, 390, true)).toBe(true);
  });

  it('B 圓角：7px 被抓，12/20/999/50% 通過', () => {
    expect(radiusOk(7, 100, 50)).toBe(false);
    expect(radiusOk(12, 100, 50)).toBe(true);
    expect(radiusOk(999, 200, 56)).toBe(true);
    expect(radiusOk(28, 56, 56)).toBe(true);
  });

  it('C–G：同類不同大、對齊差、字被裁、點擊太小、超出螢幕都被抓', () => {
    const data = {
      texts: [{
        label: 'p', ui: null, fontSize: 11, scrollW: 200, clientW: 80, scrollH: 20, clientH: 20,
        ellipsis: true, overflowX: 'hidden', overflowY: 'visible', isButton: false,
        height: 20, lineHeight: 14, color: 'rgb(0,0,0)',
      }],
      boxes: [
        box({ ui: 'icon-btn', w: 30, h: 30, radius: 7 }),
        box({ ui: 'icon-btn', x: 100, w: 70, h: 70 }),
        box({ ui: 'chip', y: 200, w: 60, h: 48 }),
        box({ ui: 'chip', x: 70, y: 209, w: 60, h: 48 }),
        box({ ui: 'chip', x: 140, y: 200, w: 60, h: 48 }),
      ],
      clickables: [{ label: 'button', ui: 'icon-btn', x: 0, y: 0, w: 30, h: 30, covered: true }],
      colors: Array.from({ length: 15 }, (_, i) => `rgb(${i},0,0)`),
      shadows: ['1px 1px 2px #111', '2px 2px 3px #222', '3px 3px 4px #333'],
      doc: { scrollW: 900, innerW: 390, bodyScrollW: 900 },
    };
    const counts = countByCode(judgeScreen(data, { screen: 'fixture', viewport: [390, 844] }));
    for (const code of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) expect(counts[code], code).toBeGreaterThan(0);
  });

  it('H 硬寫值掃描：抓硬寫、放行 var()，增加就擋', () => {
    const r = scanCssHardcoded(VIOLATION_FIXTURE_CSS);
    expect(r.total).toBe(4);
    expect(r.byProperty['font-size']).toBe(1);
    expect(compareBaseline({ total: 5, byProperty: {} }, { total: 4, byProperty: {} }).length).toBe(1);
    expect(compareBaseline({ total: 3, byProperty: {} }, { total: 4, byProperty: {} }).length).toBe(0);
  });
});
