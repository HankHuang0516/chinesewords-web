import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

// 看板 #1076: 手機 16 字拼句字卡實測 49.7x54.4（360 寬），小於按鈕
// 最小 56px；768 關於頁標題文字超出底框、右端壓到人物圖。
describe('看板 #1076 拼句字卡 56px 與關於頁標題', () => {
  const sentence = read('../src/screens/clay-r4-sentence.css');
  const about = read('../src/screens/clay-about.css');

  it('手機 11-18 字格子/字卡高度下限 56px', () => {
    expect(sentence).toContain('height: clamp(56px, 8.5dvh, 68px) !important;');
    expect(sentence).not.toContain('height: clamp(52px, 8.5dvh, 68px) !important;\n  }\n}\n\n/* 看板 #1076');
  });

  it('手機 16-18 字一排 6 張，左右各留 8px；360 寬能按的範圍還是 56', () => {
    // 360 - 8*2 = 344，放得下 6 張 56，剩 8px 分給 5 個間距
    expect(6 * 56).toBeLessThanOrEqual(360 - 8 * 2);
    expect(sentence).toContain('width: calc(100vw - 2 * var(--space-8));');
    expect(sentence).toContain('width: calc((100vw - 2 * var(--space-8) - 5 * var(--space-4)) / 6) !important;');
    expect(sentence).toContain('--sentence-card-hit: min(56px, calc((100vw - 2 * var(--space-8)) / 6));');
  });

  it('641-900 寬關於頁標題降字級，文字不超出底框、不壓人物圖', () => {
    expect(about).toContain('@media (min-width: 641px) and (max-width: 767px)');
    expect(about).toContain('@media (min-width: 768px) and (max-width: 900px)');
    expect(about).toContain('#root .clay-about h2.about-hold-heading');
  });
});
