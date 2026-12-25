import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

// 看板 #1016：小測驗答對注音壓空格框線、答錯第一列注音壓木板金邊，
// 提示文案改「點對的字，或拖進空格」（點一下也會放進去）。
// 拿掉加寬/縮放/上緣留白或改回舊文案都要 FAIL。
describe('#1016 小測驗注音不壓框＋提示文案', () => {
  const quiz = fs.readFileSync('src/screens/Quiz.tsx', 'utf8');
  const css = fs.readFileSync('src/screens/clay-nowrap.css', 'utf8');

  it('提示與手勢引導都改新文案，舊文案不留', () => {
    expect(quiz.match(/點對的字，或拖進空格/g)?.length).toBe(2);
    expect(quiz).not.toContain('看圖，把對的字拖進空格');
  });

  it('空格加寬、格內字整組縮放、句子上緣多留 8px', () => {
    expect(css).toMatch(/\.quiz-sentence \.slots > \.slot > \.ruby \{\s*zoom: \.88;/);
    expect(css).toContain('width: calc(clamp(64px, 17vw, 76px) + 16px) !important;');
    expect(css).toContain('padding-top: calc(var(--space-4) + 8px);');
    expect(css).toContain('padding-top: 14px;');
  });
});
