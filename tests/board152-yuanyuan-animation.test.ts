import { existsSync, readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { abilityAction, yuanyuanPoseSequences } from '../src/components/YuanyuanFigure';
import { actionForLineCategory } from '../src/components/CompanionBubble';
import { STORY_STAGES } from '../src/companions/story';

describe('看板 #152 圓圓動畫', () => {
  it('本領表每個本領都有對應動作', () => {
    const actions = STORY_STAGES.map((s) => abilityAction(s.ability));
    expect(actions).toEqual(['wave', 'jump', 'spin', 'clap', 'hug', 'sway', 'sing', 'dance', 'door', 'wave']);
  });
  it('台詞情境對應動作', () => {
    expect(actionForLineCategory('greeting')).toBe('wave');
    expect(actionForLineCategory('wrong2')).toBe('hug');
    expect(actionForLineCategory('correct')).toBe('celebrate');
    expect(actionForLineCategory('rest')).toBe('rest');
    expect(actionForLineCategory('prompt')).toBe('idle');
  });
  it('AI 生圖姿勢幀齊全且序列真的切換不同姿勢', () => {
    for (const f of ['idle', 'talking', 'celebrate', 'encourage', 'wave', 'rest',
      'jump', 'spin', 'clap', 'hug', 'sing', 'dance', 'thanks']) {
      const p = `public/companions-ai/yuanyuan/${f}.webp.b64`;
      expect(existsSync(p), p).toBe(true);
      expect(readFileSync(p, 'utf8').trim().length).toBeGreaterThan(1000);
    }
    for (const a of ['idle', 'talking', 'wave', 'jump', 'spin', 'clap', 'hug', 'sing', 'dance', 'door'] as const) {
      expect(new Set(yuanyuanPoseSequences[a].frames).size, a).toBeGreaterThan(1);
    }
  });
  it('rig CSS 有本領動作與 reduced-motion', () => {
    const css = readFileSync('src/components/companion-rig.css', 'utf8');
    for (const a of ['jump', 'spin', 'clap', 'sway', 'sing', 'dance', 'door', 'talking', 'rest']) {
      expect(css).toContain(`data-action="${a}"`);
    }
    expect(css).toContain('prefers-reduced-motion');
  });
  it('#163 地圖圓圓鈕縮小規則的 class 名跟 CompanionBubble 一致（漏改會蓋住第一站）', () => {
    const bubble = readFileSync('src/components/CompanionBubble.tsx', 'utf8');
    const clay = readFileSync('src/screens/clay-stages.css', 'utf8');
    expect(bubble).toContain('className="companion-face-btn"');
    expect(clay).toContain('.clay-lesson-map .companion-face-btn { width:56px; height:56px; padding:8px; box-sizing:border-box; }');
    expect(clay).toContain('.clay-lesson-map .companion-face-btn { width:56px; height:56px; padding:11px; }');
    expect(clay).not.toContain('.companion-face {');
  });
  it('快檢退回修：sprite 在 face-btn 內填滿按鈕，不固定 64px 蓋字', () => {
    const tsx = readFileSync('src/components/YuanyuanFigure.tsx', 'utf8');
    expect(tsx).toContain("'--rig-size'");
    expect(tsx).not.toContain('style={{ width: size, height: size }}');
    const css = readFileSync('src/components/companion-rig.css', 'utf8');
    expect(css).toContain('.companion-face-btn > .rig.ai-sprite { width: 100%; height: 100%; }');
    expect(css).toContain('width: var(--rig-size, 84px)');
  });
});
