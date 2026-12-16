import { describe, expect, it } from 'vitest';
import {
  dictationPromptVariants,
  pickDictationPromptVariant,
  resetDictationPromptVariant,
} from '../src/dictation/prompt';

describe('白紙默寫語音提示版本（#113）', () => {
  it('至少 2 種版本，音檔路徑不同', () => {
    expect(dictationPromptVariants.length).toBeGreaterThanOrEqual(2);
    expect(new Set(dictationPromptVariants.map((v) => v.file)).size).toBe(
      dictationPromptVariants.length,
    );
    for (const v of dictationPromptVariants) expect(v.text.length).toBeGreaterThan(0);
  });

  it('隨機挑版且不連續同一版', () => {
    resetDictationPromptVariant();
    const seen = new Set<number>();
    let prev = -1;
    for (let i = 0; i < 50; i++) {
      const v = pickDictationPromptVariant();
      expect(v).not.toBe(prev);
      seen.add(v);
      prev = v;
    }
    expect(seen.size).toBe(dictationPromptVariants.length);
  });

  it('random 固定回同一值時仍換版', () => {
    resetDictationPromptVariant();
    const a = pickDictationPromptVariant(() => 0);
    const b = pickDictationPromptVariant(() => 0);
    expect(b).not.toBe(a);
  });
});
