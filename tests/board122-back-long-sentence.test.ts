import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

// 看板 #122: Dot issue #32 (browser back reopens stroke after returning
// to the map) and #33 (long sentence tiles overflow / are covered).
describe('看板 #122 返回封存與長拼句', () => {
  it('#33 TileBoard exposes slot count for long-sentence sizing', () => {
    const tileBoard = read('../src/components/TileBoard.tsx');
    expect(tileBoard).toContain('data-count={slots.length}');
  });

  it('#33 sentence CSS shrinks 5-10 slot boards to fit 94vw', () => {
    const css = read('../src/screens/clay-r4-sentence.css');
    for (const count of [5, 6, 7, 8, 9, 10]) {
      expect(css).toContain(`.tile-board[data-count="${count}"] .slot`);
      expect(css).toContain(`calc(94vw / ${count})`);
      expect(css).toContain(`.tile-board[data-count="${count}"] .tile`);
    }
    // Long boards must not keep the 72px floor that forced overflow.
    expect(css).toMatch(/data-count="7"\] \.slot \{[^}]*min-width: 0/);
  });

  it('#32 sealed back truncates forward learning entries', () => {
    const nav = read('../src/navigation/useHashNavigation.ts');
    expect(nav).toContain('pendingSeal');
    expect(nav).toContain('seal?: boolean');
    // Duplicate landed entry pushes over the forward stack.
    expect(nav).toContain('index: entry.index + 1');
    expect(nav).toContain('write(duplicate, false)');
    const app = read('../src/App.tsx');
    expect(app).toContain('goBackSealed');
    // Char-flow exits (step back, back to map, finish) are sealed;
    // ordinary map->home back stays unsealed.
    expect(app).toContain("onBackToMap={() => goBackSealed({ name: 'map'");
    expect(app).not.toContain("onBack={() => goBackSealed({ name: 'home' })");
  });
});
