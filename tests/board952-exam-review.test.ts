import { describe, expect, it } from 'vitest';
import {
  applyScore, collectScope, createSession, defaultRange, effectiveRange,
  nextRound, roundSummary, scoreBand, type ExamSettings,
} from '../src/exam-review/review';
import type { LessonIndex } from '../src/data/types';

const lesson = (lessonNo: number, chars: string, publisher = 'kangxuan', ready = true) => ({
  id: `g3-${publisher}-${lessonNo}`, term: '上' as const, lesson: lessonNo,
  title: `第${lessonNo}課`, chars, ready, publisher, file: ready ? 'x.json' : undefined,
});

const index: LessonIndex = {
  versions: [],
  grades: [{
    grade: 3, open: true, lessonCount: 12, charCount: 0,
    terms: [{
      term: '上',
      lessons: [
        lesson(1, '天地人'), lesson(6, '日月天'), lesson(7, '山水'),
        lesson(12, '風雨'), lesson(7, '鳥蟲', 'nani'),
      ],
    }],
  }, {
    grade: 2, open: true, lessonCount: 0, charCount: 0,
    terms: [{ term: '上', lessons: [lesson(1, '春夏', 'kangxuan', false)] }],
  }],
};

describe('#952 總複習範圍切分（#908）', () => {
  it('一年級上無期中考、期末考整冊（含首課＝第 0 課）', () => {
    expect(defaultRange(1, '上', 'midterm')).toBeNull();
    expect(defaultRange(1, '上', 'final')).toEqual({ from: 0, to: 12 });
  });
  it('二到五與六上期中1-6期末7-12', () => {
    for (const g of [2, 3, 4, 5]) {
      expect(defaultRange(g, '上', 'midterm')).toEqual({ from: 1, to: 6 });
      expect(defaultRange(g, '下', 'final')).toEqual({ from: 7, to: 12 });
    }
    expect(defaultRange(6, '上', 'midterm')).toEqual({ from: 1, to: 6 });
    expect(defaultRange(6, '上', 'final')).toEqual({ from: 7, to: 12 });
  });
  it('六下期中1-5期末6-8，第九課家長勾選才納入', () => {
    expect(defaultRange(6, '下', 'midterm')).toEqual({ from: 1, to: 5 });
    expect(defaultRange(6, '下', 'final')).toEqual({ from: 6, to: 8 });
    const off: ExamSettings = { ranges: {}, grade6Lesson9: false };
    const on: ExamSettings = { ranges: {}, grade6Lesson9: true };
    expect(effectiveRange(off, 'kangxuan', 6, '下', 'final')).toEqual({ from: 6, to: 8 });
    expect(effectiveRange(on, 'kangxuan', 6, '下', 'final')).toEqual({ from: 6, to: 9 });
  });
  it('家長自訂起訖課次優先於預設', () => {
    const s: ExamSettings = { ranges: { 'kangxuan|3|上|midterm': { from: 1, to: 4 } }, grade6Lesson9: false };
    expect(effectiveRange(s, 'kangxuan', 3, '上', 'midterm')).toEqual({ from: 1, to: 4 });
  });
  it('收集去重且只算選中版本與範圍內課次', () => {
    const mid = collectScope(index, 'kangxuan', 3, '上', { from: 1, to: 6 });
    expect(mid.chars.map((c) => c.char)).toEqual(['天', '地', '人', '日', '月']);
    const fin = collectScope(index, 'kangxuan', 3, '上', { from: 7, to: 12 });
    expect(fin.chars.map((c) => c.char)).toEqual(['山', '水', '風', '雨']);
    expect(fin.preparing).toBe(false);
  });
  it('缺冊（無 ready 課）標成沒有資料', () => {
    const scope = collectScope(index, 'kangxuan', 2, '上', { from: 1, to: 6 });
    expect(scope.chars).toEqual([]);
    expect(scope.preparing).toBe(true);
  });
});

describe('#952 門檻與重寫佇列', () => {
  it('>=80 噴彩帶、60-79 算過、<60 重寫（邊界）', () => {
    expect(scoreBand(80)).toBe('confetti');
    expect(scoreBand(100)).toBe('confetti');
    expect(scoreBand(79)).toBe('pass');
    expect(scoreBand(60)).toBe('pass');
    expect(scoreBand(59)).toBe('rewrite');
    expect(scoreBand(0)).toBe('rewrite');
  });
  it('下一輪只重寫未過字，全部過才完成，成績單紀錄齊', () => {
    const chars = [
      { char: '天', lessonId: 'a', lesson: 1 },
      { char: '地', lessonId: 'a', lesson: 1 },
      { char: '人', lessonId: 'a', lesson: 1 },
    ];
    let s = createSession('kangxuan', 3, '上', 'midterm', { from: 1, to: 6 }, chars, 42);
    expect([...s.queue].sort()).toEqual(['天', '地', '人'].sort());
    s = applyScore(s, '天', 96);
    s = applyScore(s, '地', 70);
    s = applyScore(s, '人', 45);
    const sum = roundSummary(s);
    expect(sum.confetti).toBe(1);
    expect(sum.pass).toBe(1);
    expect(sum.rewrite).toEqual(['人']);
    s = nextRound(s);
    expect(s.round).toBe(2);
    expect(s.queue).toEqual(['人']);
    s = applyScore(s, '人', 88);
    expect(s.records['人']).toMatchObject({ first: 45, best: 88, rewrites: 1, done: true });
    s = nextRound(s);
    expect(s.finished).toBe(true);
  });
  it('字序洗牌不相鄰重複且種子固定可重現', () => {
    const chars = '天地人日月山水風雨'.split('').map((char) => ({ char, lessonId: 'a', lesson: 1 }));
    const a = createSession('kangxuan', 3, '上', 'midterm', { from: 1, to: 6 }, chars, 7);
    const b = createSession('kangxuan', 3, '上', 'midterm', { from: 1, to: 6 }, chars, 7);
    expect(a.queue).toEqual(b.queue);
    for (let i = 1; i < a.queue.length; i += 1) expect(a.queue[i]).not.toBe(a.queue[i - 1]);
  });
});
