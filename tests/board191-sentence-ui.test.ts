import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// 看板 #191：sentence A174 C18（audit-ui --full，BUILD 00b206e72）
// ruby 字縮到 30.6–35px、注音 16.64px 不在尺寸表；下一步圓形箭頭鈕
// 誤用 PrimaryButton，與開始拼 primary-btn 同類不同大。
const css = readFileSync(new URL('../src/screens/clay-r4-sentence.css', import.meta.url), 'utf8');
const flow = readFileSync(new URL('../src/screens/CharFlow.tsx', import.meta.url), 'utf8');

describe('board191 sentence ruby char size', () => {
  it('sentence ruby 用大字表 char-48、注音 fs-xs', () => {
    expect(css).toMatch(/\.flow-sentence\.clay-sentence \.ruby \{ font-size: var\(--fs-char-48\) !important; \}/);
    expect(css).toMatch(/\.flow-sentence\.clay-sentence \.ruby-zhuyin \{ font-size: var\(--fs-xs\) !important; \}/);
  });
  it('長句靠 ruby-line 換行放下，不縮字', () => {
    expect(css).toMatch(/sentence-show, \.sentence-done\) > \.ruby-line \{[^}]*flex-wrap: wrap;/);
  });
  it('gesture-caption 字級與陰影用 token', () => {
    expect(css).toMatch(/\.gesture-caption \{[^}]*font-size: var\(--fs-md\);[^}]*box-shadow: var\(--shadow-2\);/);
  });
  it('sentence 下一步是 next-btn，不是 primary-btn', () => {
    const sentenceNext = flow.slice(flow.indexOf("step === 'sentence' ? ("));
    expect(sentenceNext).toMatch(/data-ui="next-btn"/);
    expect(sentenceNext.slice(0, 600)).not.toMatch(/<PrimaryButton/);
  });
});
