import { readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { actionForCategory } from '../src/components/CompanionStage';

describe('看板 #152 國小角色動畫', () => {
  it('情境分類對應動作，角色專屬照 #40', () => {
    expect(actionForCategory('xiaocheng', 'greeting')).toBe('wave');
    expect(actionForCategory('xiaocheng', 'prompt')).toBe('point');
    expect(actionForCategory('xiaocheng', 'hint')).toBe('think');
    expect(actionForCategory('aju', 'wrong1')).toBe('fist');
    expect(actionForCategory('aju', 'correct')).toBe('laugh');
    expect(actionForCategory('teacher', 'prompt')).toBe('point');
    expect(actionForCategory('teacher', 'correct')).toBe('celebrate');
    expect(actionForCategory('xiaoya', 'rest')).toBe('rest');
    expect(actionForCategory('xiaoya', 'wrong2')).toBe('encourage');
    expect(actionForCategory('xiaoya', 'ending')).toBe('wave');
  });
  it('rig CSS 有分層動作與 reduced-motion，不是整圖浮動', () => {
    const css = readFileSync('src/components/companion-rig.css', 'utf8');
    for (const a of ['idle', 'talking', 'correct', 'encourage', 'wave', 'rest', 'celebrate']) {
      expect(css).toContain(`data-action="${a}"`);
    }
    expect(css).toContain('rig-blink');
    expect(css).toContain('rig-talk');
    expect(css).toContain('prefers-reduced-motion');
  });
  it('退回修：測驗單次答錯就有 encourage，完成頁 stage 不蓋返回鈕', () => {
    const quiz = readFileSync('src/screens/Quiz.tsx', 'utf8');
    // 單次答錯（wrongArtwork）分支直接演小芽 comfort=encourage，
    // 不是只有心用完的 exhausted 才有。
    expect(quiz).toContain('quiz-answer-encouragement');
    expect(quiz).toContain('<MascotReaction reaction="comfort" />');
    const complete = readFileSync('src/screens/clay-r2-complete.css', 'utf8');
    // 窄寬 stage 右移縮小避開左上返回鈕欄位，topbar 墊高保險。
    expect(complete).toContain('max-width:calc(100% - 116px)');
    expect(complete).toContain('.clay-r2-complete .topbar{z-index:7}');
  });
});
