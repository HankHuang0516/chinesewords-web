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
});
