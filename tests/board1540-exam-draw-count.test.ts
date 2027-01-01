import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  applyScore, createSession, drawChars, effectiveDrawCount, loadExamSettings,
  nextRound, normalizeDrawCountInput, saveExamSettings, traceStageOnStart,
  type ReviewChar,
} from '../src/exam-review/review';

// 看板卡 1540：總複習抽考字數用戶自己填，預設 30。
const chars = (n: number): ReviewChar[] =>
  Array.from({ length: n }, (_, i) => ({ char: String.fromCodePoint(0x4e00 + i), lessonId: 'l1', lesson: 1 }));

describe('draw count input normalization', () => {
  it('defaults to 30 when unset', () => {
    expect(normalizeDrawCountInput(undefined)).toBe(30);
    expect(normalizeDrawCountInput(null)).toBe(30);
  });
  it('blank, zero, negative and non-numeric go back to 30', () => {
    for (const raw of ['', '   ', 0, '0', -5, '-5', 'abc', Number.NaN]) {
      expect(normalizeDrawCountInput(raw)).toBe(30);
    }
  });
  it('fraction below 1 goes back to 30, never zero chars', () => {
    expect(normalizeDrawCountInput(0.5)).toBe(30);
    expect(normalizeDrawCountInput('0.5')).toBe(30);
    expect(effectiveDrawCount('0.5', 84)).toBe(30);
    expect(effectiveDrawCount(0.5, 12)).toBe(12);
    expect(drawChars(chars(84), '0.5', 7)).toHaveLength(30);
  });
  it('keeps a filled positive number', () => {
    expect(normalizeDrawCountInput(7)).toBe(7);
    expect(normalizeDrawCountInput('7')).toBe(7);
  });
});

describe('effective draw count against scope total', () => {
  it('scope smaller than default 30 uses the scope total', () => {
    expect(effectiveDrawCount(undefined, 12)).toBe(12);
    expect(effectiveDrawCount(30, 12)).toBe(12);
  });
  it('filled over total clamps to total, never pads', () => {
    expect(effectiveDrawCount(999, 84)).toBe(84);
  });
  it('blank or zero falls back to 30 then clamps to scope', () => {
    expect(effectiveDrawCount('', 84)).toBe(30);
    expect(effectiveDrawCount(0, 12)).toBe(12);
  });
});

describe('drawing chars', () => {
  it('fill 7 draws exactly 7 unique chars from the scope', () => {
    const scope = chars(84);
    const drawn = drawChars(scope, 7, 12345);
    expect(drawn).toHaveLength(7);
    expect(new Set(drawn.map((c) => c.char)).size).toBe(7);
    for (const c of drawn) expect(scope).toContainEqual(c);
  });
  it('scope of 12 with default draws all 12 without repeats', () => {
    const drawn = drawChars(chars(12), undefined, 999);
    expect(drawn).toHaveLength(12);
    expect(new Set(drawn.map((c) => c.char)).size).toBe(12);
  });
  it('fill 999 on 84 draws all 84 without repeats', () => {
    const drawn = drawChars(chars(84), 999, 999);
    expect(drawn).toHaveLength(84);
    expect(new Set(drawn.map((c) => c.char)).size).toBe(84);
  });
});

describe('drawn batch is the exam batch', () => {
  it('trace and writing use the same drawn chars; next round only rewrites failed', () => {
    const drawn = drawChars(chars(84), 7, 4242);
    const session = createSession('kangxuan', 1, '上', 'final', { from: 0, to: 12 }, drawn, 4242);
    expect(Object.keys(session.records).sort()).toEqual(drawn.map((c) => c.char).sort());
    expect([...session.queue].sort()).toEqual(drawn.map((c) => c.char).sort());

    const settings = { ranges: {}, grade6Lesson9: false, traceFirst: true, traceReps: 2, traceProgress: null };
    const stage = traceStageOnStart(settings, null, 'kangxuan|1|上|final', drawn.map((c) => c.char));
    expect([...stage.chars].sort()).toEqual(Object.keys(session.records).sort());

    // 第 1 輪：只讓第一個字沒過，其餘過；下一輪只重寫沒過的，不重抽新字。
    let s = session;
    const failed = s.queue[0];
    for (const c of [...s.queue]) s = applyScore(s, c, c === failed ? 10 : 90);
    const round2 = nextRound(s);
    expect(round2.queue).toEqual([failed]);
    expect(Object.keys(round2.records)).toHaveLength(7);
  });
});

describe('draw count persistence', () => {
  it('remembers the last filled value across reload', () => {
    const store = new Map<string, string>();
    const fake = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
    };
    const original = globalThis.localStorage;
    Object.defineProperty(globalThis, 'localStorage', { value: fake, configurable: true });
    try {
      expect(loadExamSettings().drawCount).toBe(30);
      saveExamSettings({ ranges: {}, grade6Lesson9: false, drawCount: 7 });
      expect(loadExamSettings().drawCount).toBe(7);
    } finally {
      Object.defineProperty(globalThis, 'localStorage', { value: original, configurable: true });
    }
  });
});

describe('draw count field on select screen', () => {
  const src = readFileSync(new URL('../src/screens/ExamReview.tsx', import.meta.url), 'utf8');
  it('is a numeric-keyboard field showing scope total and drawn count', () => {
    expect(src).toContain('data-testid="exam-draw-count"');
    expect(src).toContain('inputMode="numeric"');
    expect(src).toContain('這個範圍共');
    expect(src).toContain('drawChars(');
  });
});
