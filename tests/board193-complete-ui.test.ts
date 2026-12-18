import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/* 看板 #193（#159 complete B36 C18 G6）：
   - B：scrollbar grip 圓角 50% 計算值被 audit 誤讀 50px，改 pill token
   - C：完成頁 back/next/home 三顆 icon-btn 同共用尺寸 --size-icon-btn
   - G：next 置中、home 右側同底線，不重疊 */
const complete = readFileSync('src/screens/clay-r2-complete.css', 'utf8');
const scrollbar = readFileSync('src/components/overlay-scrollbar.css', 'utf8');
const storybook = readFileSync('src/screens/Storybook.tsx', 'utf8');

describe('board193 complete ui', () => {
  it('scrollbar grip 圓角用 pill token', () => {
    const grip = scrollbar.slice(scrollbar.indexOf('.overlay-scrollbar-grip'));
    expect(grip).toContain('border-radius: var(--radius-pill)');
    expect(grip).not.toContain('--radius-circle');
  });

  it('完成頁 icon-btn 同共用尺寸、頁首距邊 16', () => {
    expect(complete).toContain('.round-btn[data-ui="icon-btn"]');
    expect(complete).toContain('width: var(--size-icon-btn) !important');
    expect(complete).toContain('height: var(--size-icon-btn) !important');
    expect(complete).toContain('border-radius: var(--radius-pill) !important');
    expect(complete).toContain('top: var(--space-16) !important');
    expect(complete).toContain('left: var(--space-16) !important');
  });

  it('next 是獨立 next-btn 寬版 CTA、home 右側同底線不重疊', () => {
    expect(storybook).toContain('data-ui="next-btn"');
    expect(complete).toContain('.r2-complete-next[data-ui="next-btn"]');
    expect(complete).toContain('width: calc(var(--size-btn-h) * 3) !important');
    expect(complete).toContain('left: calc(44% - var(--size-btn-h) * 1.5) !important');
    expect(complete).toContain('left: calc(78% - var(--size-icon-btn) / 2) !important');
    expect(complete).toContain('bottom: var(--space-16) !important');
  });
});
