import { describe, expect, it } from 'vitest';
import { resumableTraceProgress, traceStageOnStart } from '../src/exam-review/review';

// 看板卡 1567：先描寫描到第2字返回選範圍，再按開始寫要接回同一字單第2字，不重抽重頭。
const scopeChars = Array.from({ length: 84 }, (_, i) => `字${i}`);
const savedChars = scopeChars.slice(10, 40); // 抽考 30 字
const settings = {
  ranges: {}, grade6Lesson9: false, traceFirst: true, traceReps: 2, drawCount: 30,
  traceProgress: { scopeKey: 'hanlin|3|上|midterm', chars: savedChars, reps: 2, index: 1, rep: 0 },
};

describe('board1567 先描寫返回接續', () => {
  it('同範圍同遍數同抽考字數：沿用保存字單接回第2字', () => {
    const p = resumableTraceProgress(settings, 'hanlin|3|上|midterm', scopeChars, 30);
    expect(p?.chars).toEqual(savedChars);
    expect(p?.index).toBe(1);
    const stage = traceStageOnStart(settings, null, 'hanlin|3|上|midterm', p!.chars);
    expect(stage.phase).toBe('tracing');
    expect(stage.index).toBe(1);
    expect(stage.chars[1]).toBe(savedChars[1]);
  });
  it('改抽考字數或遍數或範圍：不接續（重頭）', () => {
    expect(resumableTraceProgress(settings, 'hanlin|3|上|midterm', scopeChars, 20)).toBeNull();
    expect(resumableTraceProgress({ ...settings, traceReps: 3 }, 'hanlin|3|上|midterm', scopeChars, 30)).toBeNull();
    expect(resumableTraceProgress(settings, 'hanlin|3|上|final', scopeChars, 30)).toBeNull();
    expect(resumableTraceProgress(settings, 'hanlin|3|上|midterm', scopeChars.slice(0, 20), 30)).toBeNull();
  });
});
