import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// 看板 #189：locked-grade A8 B48 E30 + locked-quiz A1 B2（audit-ui --full，BUILD 00b206e72）
// 修法在 clay-round-one.css 尾段以 tokens 覆寫；此測試鎖住覆寫不被拿掉。
const css = readFileSync(new URL('../src/screens/clay-round-one.css', import.meta.url), 'utf8');
const tail = css.slice(css.indexOf('看板 #189'));

describe('board189 locked-grade/locked-quiz UI tokens', () => {
  it('尾段覆寫存在', () => {
    expect(tail.length).toBeGreaterThan(0);
  });
  it('圓形鈕圓角用膠囊 token（B：50% 被 audit 讀成 50px）', () => {
    expect(tail).toMatch(/\.r1-entry \.round-btn \{[^}]*border-radius: var\(--radius-pill\)/);
  });
  it('年級鈕圓角/字級用尺寸表且 line-height 拉開（A/B/E）', () => {
    expect(tail).toMatch(/\.r1-grade-button \{[^}]*border-radius: var\(--radius-card\)/);
    expect(tail).toMatch(/\.r1-grade-button \{[^}]*font-size: var\(--fs-xs\)/);
    expect(tail).toMatch(/\.r1-grade-button \{[^}]*line-height: 2/);
  });
  it('鎖定面板標題與載入訊息字級用尺寸表（A）', () => {
    expect(tail).toMatch(/\.r1-lock-panel > h1 \{[^}]*font-size: var\(--fs-xl\)/);
    expect(tail).toMatch(/\.r1-load-message \{[^}]*font-size: var\(--fs-lg\)/);
  });
  it('覆寫段不新增硬寫 font-size/border-radius（H 不增加）', () => {
    const decls = tail.match(/(font-size|border-radius)\s*:\s*[^;}]+/g) ?? [];
    for (const d of decls) expect(d).toContain('var(--');
  });
});
