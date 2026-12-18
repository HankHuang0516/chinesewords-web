import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// 看板 #195：map B26 G8（scrollbar-grip 圓角、scroll-cue/station 重疊）
const grip = readFileSync('src/components/overlay-scrollbar.css', 'utf8');
const map = readFileSync('src/screens/r3-map.css', 'utf8');

describe('board195 map UI', () => {
  it('scrollbar grip 用膠囊圓角，不用 50%（audit 讀成 50px 判 B）', () => {
    const block = grip.match(/\.overlay-scrollbar-grip \{[^}]*\}/)?.[0] ?? '';
    expect(block).toContain('border-radius: var(--radius-pill)');
    expect(block).not.toContain('--radius-circle');
  });
  it('dense map-path 桌面有上間距，首排 station 不蓋 scroll-cue', () => {
    expect(map).toContain('#root .clay-lesson-map-dense .map-path { margin-top: var(--space-16); }');
  });
  it('1280 非 dense 站體縮到 100px 不互疊', () => {
    expect(map).toContain('width: 100px; height: 100px');
  });
});
