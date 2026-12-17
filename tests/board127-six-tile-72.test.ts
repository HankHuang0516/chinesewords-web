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
