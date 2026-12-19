import { existsSync, readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { actionForCategory, poseSequences } from '../src/components/CompanionStage';

describe('看板 #152 國小角色動畫（Hank #131 AI 生圖轉動畫）', () => {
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
  it('退回修：測驗單次答錯就有 encourage，完成頁 stage 不蓋返回鈕', () => {
    const quiz = readFileSync('src/screens/Quiz.tsx', 'utf8');
    expect(quiz).toContain('quiz-answer-encouragement');
    expect(quiz).toContain('<MascotReaction reaction="comfort" />');
    const complete = readFileSync('src/screens/clay-r2-complete.css', 'utf8');
    expect(complete).toContain('max-width:calc(100% - 116px)');
    expect(complete).toContain('.clay-r2-complete .topbar{z-index:7}');
  });
  it('每位角色 AI 姿勢幀齊全（待機/說話/慶祝/鼓勵/揮手/休息）', () => {
    for (const role of ['xiaocheng', 'aju', 'xiaoya', 'teacher']) {
      for (const frame of ['idle', 'talking', 'celebrate', 'encourage', 'wave', 'rest']) {
        const p = `public/companions-ai/${role}/${frame}.webp.b64`;
        expect(existsSync(p), p).toBe(true);
        expect(readFileSync(p, 'utf8').trim().length).toBeGreaterThan(1000);
      }
    }
    for (let i = 0; i < 6; i++) {
      expect(existsSync(`public/companions-ai/xiaoya/growth-${i}.webp.b64`)).toBe(true);
    }
  });
  it('姿勢幀序列真的切換不同姿勢，CSS 有分層微動與 reduced-motion', () => {
    for (const a of ['idle', 'talking', 'correct', 'encourage', 'wave', 'celebrate'] as const) {
      expect(new Set(poseSequences[a].frames).size, a).toBeGreaterThan(1);
    }
    const css = readFileSync('src/components/companion-rig.css', 'utf8');
    for (const a of ['idle', 'talking', 'correct', 'encourage', 'wave', 'rest', 'celebrate']) {
      expect(css).toContain(`data-action="${a}"`);
    }
    expect(css).toContain('ai-breathe');
    expect(css).toContain('ai-jump');
    expect(css).toContain('prefers-reduced-motion');
  });
  it('快檢退回修：sprite 尺寸由容器決定，不固定 84px 蓋字/超出', () => {
    const tsx = readFileSync('src/components/CompanionStage.tsx', 'utf8');
    expect(tsx).not.toContain('size = 84');
    const css = readFileSync('src/components/companion-rig.css', 'utf8');
    expect(css).toContain('.companion-btn .rig.ai-sprite { width: clamp(56px, 14vw, 84px)');
    expect(css).toContain('.map-companions .companion-btn .rig.ai-sprite { width: 52px; }');
    expect(css).toContain('.mascot-reaction > .rig.ai-sprite { width: 100%; height: 100%; }');
  });
});
