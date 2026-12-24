import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/* 看板 #177（Hank #131）：UI 文字不自動換行＋換行遮擋排版檢查
   - clay-nowrap.css：標題/按鈕/標籤單行，長文例外還原
   - audit-overflow.cjs：逐元件量行數/裁切/可點被蓋，舊反例必須失敗
     （反例實跑：node scripts/audit-nowrap-fixture.cjs） */
const css = readFileSync('src/screens/clay-nowrap.css', 'utf8');
const audit = readFileSync('scripts/audit-overflow.cjs', 'utf8');
const fixture = readFileSync('scripts/audit-nowrap-fixture.cjs', 'utf8');
const main = readFileSync('src/main.tsx', 'utf8');

describe('board177 nowrap', () => {
  it('全站 UI 文字單行規則有掛進 main', () => {
    expect(main).toContain("import './screens/clay-nowrap.css'");
    expect(css).toContain('white-space: nowrap');
    expect(css).toContain('.map-title');
  });

  it('筆順頁標題手機獨立一列單行，在按鈕正下方（Hank 例；12/25 起不再伸到按鈕底下）', () => {
    expect(css).toContain('main.flow-stroke');
    expect(css).toMatch(/grid-area: 1 \/ 1 \/ auto \/ -1;[\s\S]*?margin: calc\(var\(--size-icon-btn\) \+ var\(--space-12\)\) 0 0;[\s\S]*?white-space: nowrap;/);
    expect(css).toContain('font-size: var(--fs-lg)');
  });

  it('長文例外還原多行（生字清單/台詞氣泡/對話框）', () => {
    expect(css).toContain('.lesson-chars');
    expect(css).toContain('.companion-bubble-text');
    expect(css).toContain('#root dialog');
    expect(css).toContain('white-space: normal');
  });

  it('audit 新增換行/裁切/可點被蓋檢查與長文例外清單', () => {
    expect(audit).toContain('UI文字換行');
    expect(audit).toContain('UI文字被裁切');
    expect(audit).toContain('可點被蓋住');
    expect(audit).toContain('LONG_FORM');
    expect(audit).toContain('.lesson-chars');
    expect(audit).toContain('.companion-bubble-text');
  });

  it('舊反例 fixture 存在且要求舊版失敗、修好版 0 筆', () => {
    expect(fixture).toContain('看筆順、寫一寫');
    expect(fixture).toContain('UI文字換行');
    expect(fixture).toContain('可點被蓋住');
    expect(fixture).toContain('fixedFindings.length === 0');
  });

  it('退回三處標題單行（家長課名/關於標題/福利社面板）', () => {
    expect(css).toContain('.parent-lesson-title');
    expect(css).toContain('.about-hold-heading');
    expect(css).toContain('.clay-support-dialog h2');
    expect(css).toContain('h1, h2, h3');
  });

  it('audit 長文例外不整包豁免 about-/parent-/support- 前綴', () => {
    expect(audit).not.toContain('[class*="parent-"]');
    expect(audit).not.toContain('[class*="about-"]');
    expect(audit).not.toContain('[class*="support-"]');
    expect(audit).toContain('.about-link-note');
    expect(fixture).toContain('parent-lesson-title');
    expect(fixture).toContain('about-hold-heading');
    expect(fixture).toContain('福利社');
  });

  it('測驗結果鈕不套固定寬（字不被擠成直排）', () => {
    const quiz = readFileSync('src/screens/clay-r2-quiz.css', 'utf8');
    expect(quiz).toContain('.quiz-actions .next-btn[data-ui="next-btn"]');
    expect(css).toContain('.quiz-result-controls .next-btn');
  });
});
