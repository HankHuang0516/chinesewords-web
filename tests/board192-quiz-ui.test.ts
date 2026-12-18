import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// 看板 #192：quiz A27 C9（audit-ui --full，BUILD 00b206e72）
// 手機句子注音字 fs-lg/fs-sm（24/18）不在大字表且與字卡 48 不一致；
// 修法：clay-nowrap.css 手機段句子 ruby 一律 var(--fs-char-48)，長句換行不縮字。
const css = readFileSync(new URL('../src/screens/clay-nowrap.css', import.meta.url), 'utf8');

describe('board192 quiz ruby char size', () => {
  it('手機句子 ruby 用大字表 char-48（一般與長句）', () => {
    expect(css).toMatch(/\.quiz-sentence \.slots > \.ruby \{\s*font-size: var\(--fs-char-48\) !important;/);
    expect(css).toMatch(/data-long-prompt="true"\] \.slots > \.ruby \{\s*font-size: var\(--fs-char-48\) !important;/);
  });
  it('不再把句子 ruby 縮到 fs-lg/fs-sm', () => {
    expect(css).not.toMatch(/\.slots > \.ruby \{\s*font-size: var\(--fs-(lg|sm)\)/);
  });
  it('長句靠 slots 換行放下（寬度吃滿、不溢出）', () => {
    expect(css).toMatch(/\.quiz-sentence \.slots \{[^}]*flex-wrap: wrap;/);
    expect(css).toMatch(/\.quiz-sentence \.slots \{[^}]*max-width: 100%;/);
  });
});

describe('board192 quiz shadow kinds (退回 B18)', () => {
  const guide = readFileSync(new URL('../src/components/gesture-guide.css', import.meta.url), 'utf8');
  it('gesture-caption 陰影用 --shadow-2 token（與 round-btn 同種）', () => {
    expect(guide).toMatch(/\.gesture-caption \{[^}]*box-shadow: var\(--shadow-2\);/);
  });
  it('不再有自訂柔陰影（quiz 第 3 種陰影）', () => {
    expect(guide).not.toMatch(/box-shadow: 0 8px 18px/);
  });
});
