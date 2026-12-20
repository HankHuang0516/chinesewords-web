import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('只在回饋表單開啟時解除家長進度卡的堆疊限制', () => {
  const css = readFileSync('src/screens/clay-parent.css', 'utf8');
  expect(css).toMatch(/\.parent-progress-board:has\(\.parent-feedback-backdrop\)\s*\{\s*z-index:\s*auto\s*;/);
  expect(css).toMatch(/\.parent-progress-board\s*\{\s*position:\s*relative;\s*z-index:\s*2\s*\}/);
});

it('意見回饋入口鈕的寬度保留左右留白，不讓其他最小寬度規則蓋掉', () => {
  const page = readFileSync('src/screens/clay-parent.css', 'utf8');
  const form = readFileSync('src/components/parent-feedback.css', 'utf8');
  const rule = page.match(/\.parent-feedback-entry\s*>\s*\.parent-feedback-open\s*\{([^}]*)\}/)?.[1];
  expect(rule).toMatch(/min-width:\s*0\s*!important;/);
  expect(rule).toContain('max-width: min(var(--size-btn-w), calc(100% - var(--space-4) - var(--space-4)))');
  expect(form).not.toMatch(/\.parent-feedback-entry[^{}]*\.parent-feedback-open\s*\{/);
});
