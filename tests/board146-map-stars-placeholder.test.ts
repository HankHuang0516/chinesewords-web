import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../src/kids-accessibility.css', import.meta.url), 'utf8');

// 看板 #146: Dot issue #42, empty-star 404 placeholder overflowed the map.
describe('看板 #146 空星缺圖佔位寬度', () => {
  it('applies the star shrink limit to the .art-slot placeholder span too', () => {
    const block = css.slice(css.indexOf('看板 #146'));
    expect(block).toMatch(
      /\.clay-map-stars > img,\s*\n#root \.clay-map-stars > \.art-slot \{[^}]*min-width: 0 !important;[^}]*width: 100% !important;[^}]*max-width: 100% !important;/,
    );
  });

  it('gives the placeholder the star box so 12 slots keep their size', () => {
    const block = css.slice(css.indexOf('看板 #146'));
    expect(block).toMatch(
      /\.clay-map-stars > \.art-placeholder \{[^}]*width: clamp\(23px, 3\.8vw, 46px\) !important;[^}]*aspect-ratio: 1;[^}]*padding: 0 !important;/,
    );
    // 12 placeholders at the 23px floor fit a 360px phone rewards row.
    expect(12 * 23).toBeLessThan(360);
  });

  it('does not mask the overflow with overflow-x: hidden', () => {
    const block = css.slice(css.indexOf('看板 #146'));
    expect(block).not.toContain('overflow-x');
  });
});
