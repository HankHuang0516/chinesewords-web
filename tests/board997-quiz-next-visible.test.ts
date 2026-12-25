import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

// 看板 #997：注音選項擠到第二排時，下一題／下一關被擠出首屏。
describe('看板 #997 測驗按鈕首屏可見', () => {
  it('小測驗選項列不換行、卡片等分縮放，注音不裁切', () => {
    const css = read('../src/styles.css');
    expect(css).toContain('.quiz-screen.flow-screen .tray { flex-wrap: nowrap; }');
    expect(css).toContain('width: min(80px, calc((100% - 15px) / 4));');
  });

  it('矮手機縮插圖不縮按鈕（≥56px）', () => {
    const css = read('../src/styles.css');
    expect(css).toContain('@media (max-width: 480px) and (max-height: 680px)');
    expect(css).toContain('.quiz-screen.flow-screen .quiz-pic > img { height: clamp(52px, 12dvh, 96px); }');
    const pic = read('../src/screens/picture-quiz.css');
    expect(pic).toContain('@media (max-width: 640px) and (max-height: 600px)');
    expect(pic).toContain('.picture-quiz .flow-footer .next-btn { min-height: 60px; }');
  });

  it('完成畫面再玩一次／下一關同一列（#985 既有）', () => {
    const css = read('../src/styles.css');
    expect(css).toContain('.quiz-finished-actions .big-btn {\n  flex: 1 1 0; min-width: 0; min-height: 64px;');
  });
});
