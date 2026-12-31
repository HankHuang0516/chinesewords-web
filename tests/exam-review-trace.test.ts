import { describe, expect, it } from 'vitest';
import {
  advanceTrace, clampTraceReps, traceProgressMatches, type TraceProgress,
} from '../src/exam-review/review';

// 看板卡 1443：先描寫再開始（預設關、遍數預設 2 可改 1–5、記住描到第幾個字）。
describe('trace reps', () => {
  it('defaults to 2 and clamps to 1-5', () => {
    expect(clampTraceReps(undefined)).toBe(2);
    expect(clampTraceReps(0)).toBe(1);
    expect(clampTraceReps(1)).toBe(1);
    expect(clampTraceReps(3)).toBe(3);
    expect(clampTraceReps(9)).toBe(5);
  });
});

describe('trace progress', () => {
  const base: TraceProgress = {
    scopeKey: 'kangxuan|1|上|final', chars: ['一', '二', '三'], reps: 2, index: 0, rep: 0,
  };
  it('advances rep then char, ends with null', () => {
    const seen: string[] = [];
    let p: TraceProgress | null = base;
    while (p) { seen.push(`${p.chars[p.index]}:${p.rep + 1}`); p = advanceTrace(p); }
    expect(seen).toEqual(['一:1', '一:2', '二:1', '二:2', '三:1', '三:2']);
  });
  it('1 rep and 3 reps each cover every char exactly', () => {
    for (const reps of [1, 3]) {
      let p: TraceProgress | null = { ...base, reps };
      let count = 0;
      while (p) { count += 1; p = advanceTrace(p); }
      expect(count).toBe(3 * reps);
    }
  });
  it('only resumes for same scope, same char order and same reps', () => {
    const p = { ...base, index: 1, rep: 1 };
    expect(traceProgressMatches(p, base.scopeKey, ['一', '二', '三'], 2)).toBe(true);
    expect(traceProgressMatches(p, 'nani|1|上|final', ['一', '二', '三'], 2)).toBe(false);
    expect(traceProgressMatches(p, base.scopeKey, ['二', '一', '三'], 2)).toBe(false);
    expect(traceProgressMatches(p, base.scopeKey, ['一', '二'], 2)).toBe(false);
    expect(traceProgressMatches(p, base.scopeKey, ['一', '二', '三'], 3)).toBe(false);
    expect(traceProgressMatches({ ...p, index: 3 }, base.scopeKey, ['一', '二', '三'], 2)).toBe(false);
    expect(traceProgressMatches(null, base.scopeKey, ['一', '二', '三'], 2)).toBe(false);
  });
});

import { traceBeforeWriting } from '../src/exam-review/review';
describe('resume cannot skip unfinished trace', () => {
  const chars = ['一', '二', '三'];
  const settings = { ranges: {}, grade6Lesson9: false, traceFirst: true, traceReps: 2,
    traceProgress: { scopeKey: 'kangxuan|1|上|final', chars, reps: 2, index: 0, rep: 1 } };
  it('resume entry returns saved trace when writing not started', () => {
    expect(traceBeforeWriting(settings, 'kangxuan|1|上|final', chars, false)?.rep).toBe(1);
  });
  it('no trace when writing already started or switch off', () => {
    expect(traceBeforeWriting(settings, 'kangxuan|1|上|final', chars, true)).toBeNull();
    expect(traceBeforeWriting({ ...settings, traceFirst: false }, 'kangxuan|1|上|final', chars, false)).toBeNull();
  });
});

describe('trace done persisted in session', () => {
  const chars = ['一', '二', '三'];
  const settings = { ranges: {}, grade6Lesson9: false, traceFirst: true, traceReps: 2, traceProgress: null };
  it('does not re-trace after trace completed but writing not submitted', () => {
    // 全部描完進默寫、未交卷返回續寫：traceDone=true 就不可重描
    expect(traceBeforeWriting(settings, 'kangxuan|1|上|final', chars, false, true)).toBeNull();
  });
  it('still traces when not done', () => {
    expect(traceBeforeWriting(settings, 'kangxuan|1|上|final', chars, false, false)).not.toBeNull();
  });
});

import { traceStageOnStart, type TraceStage } from '../src/exam-review/review';
describe('trace state machine (all past counterexamples)', () => {
  const chars = ['一', '二', '三']; const key = 'kangxuan|1|上|final';
  const on = { ranges: {}, grade6Lesson9: false, traceFirst: true, traceReps: 2, traceProgress: null };
  const st = (phase: TraceStage['phase'], extra = {}): TraceStage => ({ phase, scopeKey: key, chars, reps: 2, index: 0, rep: 1, ...extra });
  it('tracing resume keeps position (cannot skip)', () => {
    expect(traceStageOnStart(on, st('tracing'), key, chars)).toMatchObject({ phase: 'tracing', rep: 1 });
  });
  it('writing (traced, not submitted) never re-traces', () => {
    expect(traceStageOnStart(on, st('writing'), key, chars).phase).toBe('writing');
  });
  it('submitted never re-traces', () => {
    expect(traceStageOnStart(on, st('submitted'), key, chars).phase).toBe('submitted');
  });
  it('switch off goes writing; fresh on goes tracing', () => {
    expect(traceStageOnStart({ ...on, traceFirst: false }, null, key, chars).phase).toBe('writing');
    expect(traceStageOnStart(on, null, key, chars)).toMatchObject({ phase: 'tracing', index: 0, rep: 0 });
  });
  it('changed reps/order while tracing restarts trace', () => {
    expect(traceStageOnStart({ ...on, traceReps: 3 }, st('tracing'), key, chars)).toMatchObject({ phase: 'tracing', reps: 3, index: 0, rep: 0 });
    expect(traceStageOnStart(on, st('tracing'), key, ['二', '一', '三'])).toMatchObject({ phase: 'tracing', index: 0, rep: 0 });
  });
  it('legacy session already writing migrates to submitted, no trace', () => {
    expect(traceStageOnStart(on, null, key, chars, true).phase).toBe('submitted');
  });
});

import { applyTraceFinish } from '../src/exam-review/review';
describe('trace finish persist failure (Dot last item)', () => {
  it('does not clear progress or transition when stage save fails', () => {
    let committed = false;
    expect(applyTraceFinish(() => false, () => { committed = true; })).toBe(false);
    expect(committed).toBe(false);
  });
  it('commits only after stage save succeeds', () => {
    const order: string[] = [];
    expect(applyTraceFinish(() => { order.push('save'); return true; }, () => order.push('commit'))).toBe(true);
    expect(order).toEqual(['save', 'commit']);
  });
});
