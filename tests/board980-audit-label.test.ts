import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// 看板 #980 部署快檢真擋點：390 寬地圖「題庫挑戰」標籤（80px）
// 中心距邊 37px 時左溢 1px（audit-overlap realBlockers=2）。
// station-wrap 手機 clamp 邊距須 >= 42px（標籤半寬 40 + 2px 安全距）。
describe('board980 audit station label edge', () => {
  it('mobile station-wrap clamp keeps label inside viewport', () => {
    const css = readFileSync('src/screens/clay-stages.css', 'utf8');
    const m = css.match(/\.clay-lesson-map \.station-wrap \{ left:clamp\((\d+)px,var\(--map-mx\),calc\(100% - (\d+)px\)\)/);
    expect(m).not.toBeNull();
    expect(Number(m![1])).toBeGreaterThanOrEqual(42);
    expect(Number(m![2])).toBeGreaterThanOrEqual(42);
  });
});
