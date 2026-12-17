import { readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { abilityAction } from '../src/components/YuanyuanFigure';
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
  it('rig CSS 有本領動作與 reduced-motion', () => {
    const css = readFileSync('src/components/companion-rig.css', 'utf8');
    for (const a of ['jump', 'spin', 'clap', 'sway', 'sing', 'dance', 'door', 'talking', 'rest']) {
      expect(css).toContain(`data-action="${a}"`);
    }
    expect(css).toContain('prefers-reduced-motion');
  });
});
