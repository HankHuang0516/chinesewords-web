import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../src/screens/clay-r4-sentence.css', import.meta.url), 'utf8');

// 看板 #127: Dot issue #35, six-slot sentence tiles/slots >=72px on phones.
describe('看板 #127 六字拼句至少72px', () => {
  it('wraps six slots/tiles 4+2 at phone widths with a 72px floor', () => {
    const block = css.slice(css.indexOf('看板 #127'));
    expect(block).toContain('@media (max-width: 480px)');
    expect(block).toMatch(/data-count="6"\] \.slots,\s*\n[^}]*data-count="6"\] \.tray \{[^}]*flex-wrap: wrap/);
    expect(block).toMatch(/data-count="6"\] \.slot \{[^}]*width: 22.5vw !important;[^}]*min-width: 72px;[^}]*min-height: 72px;/);
    expect(block).toMatch(/data-count="6"\] \.tile \{[^}]*width: 21.5vw !important;[^}]*min-width: 72px;[^}]*min-height: 72px;/);
    // 4 per row at 360px incl. gaps stays within 94vw; tile 77.4px.
    expect(4 * 22.5 + 3 * 0.8).toBeLessThanOrEqual(94);
    expect(4 * 21.5 + 3 * 2).toBeLessThanOrEqual(94);
    expect(0.215 * 360).toBeGreaterThanOrEqual(72);
  });

  it('keeps the #122 seven-slot shrink rule unchanged', () => {
    expect(css).toContain('.tile-board[data-count="7"] .slot { width: min(15.5vw, calc(94vw / 7), calc(940px / 7)) !important; min-width: 0;');
    expect(css).not.toMatch(/@media \(max-width: 480px\) \{[^}]*data-count="7"/);
  });
});

// 看板 #127 退回修: 1024px mascot/next covered first/last tray tiles.
describe('看板 #127 六字平板遮擋', () => {
  it('narrows six-slot board and shrinks mascot/next above 760px', () => {
    const block = css.slice(css.indexOf('看板 #127 退回修'));
    expect(block).toContain('@media (min-width: 761px)');
    expect(block).toMatch(/data-count="6"\] \.slot \{ width: min\(15\.5vw, calc\(66vw \/ 6\), calc\(820px \/ 6\)/);
    expect(block).toMatch(/data-count="6"\] \.tile \{ width: min\(14\.2vw, calc\(\(66vw - 5 \* 0\.6vw\) \/ 6\), calc\(\(820px - 5 \* 0\.6vw\) \/ 6\)/);
    expect(block).toMatch(/r1-learning-mascot \{\s*width: 12vw;/);
    expect(block).toContain('--r1-next-size: 10vw;');
    // 12/26：整個區塊改成對齊畫面中間，六字不用再另外往右推
    expect(block).not.toContain('100vw - 980px');
    expect(block).toMatch(/\.build-section \{ max-width: none; \}/);
    // Board spans 66vw centered: left edge 17vw clears mascot box
    // (0.8vw + 12vw) plus rotated-tile widening, right edge 83vw clears
    // next (100 - 1 - 10 = 89vw). 820px cap keeps 1280px clear too.
    expect((100 - 66) / 2).toBeGreaterThan(0.8 + 12 + 3);
    expect(100 - (100 - 66) / 2).toBeLessThan(100 - 1 - 10 - 3);
    // Still >=72px at the 761px breakpoint.
    expect((66 / 6 / 100) * 761).toBeGreaterThanOrEqual(72);
    expect(((66 - 3) / 6 / 100) * 761).toBeGreaterThanOrEqual(72);
  });
});
