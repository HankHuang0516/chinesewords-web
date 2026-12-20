import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('只在回饋表單開啟時解除家長進度卡的堆疊限制', () => {
  const css = readFileSync('src/screens/clay-parent.css', 'utf8');
  expect(css).toMatch(/\.parent-progress-board:has\(\.parent-feedback-backdrop\)\s*\{\s*z-index:\s*auto\s*;/);
  expect(css).toMatch(/\.parent-progress-board\s*\{\s*position:\s*relative;\s*z-index:\s*2\s*\}/);
});
