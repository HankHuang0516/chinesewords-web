import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

// 看板 #449 (#355): 11-18 slot sentence boards must wrap so every slot
// and tile stays visible and tappable at 360/390/1280. The #122 shrink
// rules stop at 10; without the long-board rules a 15-slot board kept
// target size in one nowrap row and overflowed both edges.
describe('看板 #449 長拼句 11-18 格換行', () => {
  const css = read('../src/screens/clay-r4-sentence.css');

  it('11-18 格都有欄數規則，15 格桌機 8 欄', () => {
    expect(css).toContain('[data-count="11"],[data-count="12"]) { --sentence-long-cols: 6; }');
    expect(css).toContain('[data-count="13"],[data-count="14"]) { --sentence-long-cols: 7; }');
    expect(css).toContain('[data-count="15"],[data-count="16"]) { --sentence-long-cols: 8; }');
    expect(css).toContain('[data-count="17"],[data-count="18"]) { --sentence-long-cols: 9; }');
  });

  it('11-18 格 slots/tray 換行且寬度由欄數預算', () => {
    for (const count of [11, 12, 13, 14, 15, 16, 17, 18]) {
      expect(css).toContain(`[data-count="${count}"]`);
    }
    expect(css).toContain('flex-wrap: wrap;\n  width: min(94vw, 940px);');
    expect(css).toContain('width: calc((min(94vw, 940px) - (var(--sentence-long-cols) - 1) * var(--space-8)) / var(--sentence-long-cols)) !important;');
  });

  it('手機 11-15 格 5 欄、16-18 格 6 欄（16 格排 5 欄會多出第 4 行，提示蓋到格子、最後一張掉出畫面）', () => {
    expect(css).toContain('[data-count="14"],[data-count="15"]) { --sentence-long-cols: 5; }');
    expect(css).toContain('[data-count="16"],[data-count="17"],[data-count="18"]) { --sentence-long-cols: 6; }');
  });
});
