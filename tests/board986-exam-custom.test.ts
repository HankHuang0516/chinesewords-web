import { describe, expect, it } from 'vitest';
import {
  collectCustomScope, createSession, pickableLessons,
} from '../src/exam-review/review';
import type { LessonIndex } from '../src/data/types';

const lesson = (lessonNo: number, chars: string, ready = true) => ({
  id: `g3-kangxuan-${lessonNo}`, term: '上' as const, lesson: lessonNo,
  title: `第${lessonNo}課`, chars, ready, publisher: 'kangxuan',
  file: ready ? 'x.json' : undefined,
});
const index: LessonIndex = {
  versions: [],
  grades: [{
    grade: 3, open: true, lessonCount: 12, charCount: 0,
    terms: [{
      term: '上',
      lessons: [
        lesson(1, '天地人'), lesson(2, '日月'), lesson(6, '山水天'),
        lesson(7, '風雨'), lesson(12, '鳥蟲'), lesson(8, '魚', false),
      ],
    }],
  }],
};

describe('#986 家長客製化挑課', () => {
  it('可挑課清單照課次排序、標 ready 與字數', () => {
    const list = pickableLessons(index, 'kangxuan', 3, '上');
    expect(list.map((l) => l.lesson)).toEqual([1, 2, 6, 7, 8, 12]);
    expect(list.find((l) => l.lesson === 8)?.ready).toBe(false);
  });
  it('只勾 1 課：只出該課生字', () => {
    const s = collectCustomScope(index, 'kangxuan', 3, '上', [2]);
    expect(s.chars.map((c) => c.char)).toEqual(['日', '月']);
    expect(s.chars.every((c) => c.lesson === 2)).toBe(true);
  });
  it('勾不連續＋跨單元（1、7、12）：逐字只來自勾選課、去重', () => {
    const s = collectCustomScope(index, 'kangxuan', 3, '上', [12, 1, 7]);
    expect(s.chars.map((c) => c.char)).toEqual(['天', '地', '人', '風', '雨', '鳥', '蟲']);
    expect(new Set(s.chars.map((c) => c.lesson))).toEqual(new Set([1, 7, 12]));
  });
  it('0 課：空範圍、不可開始（非 preparing）', () => {
    const s = collectCustomScope(index, 'kangxuan', 3, '上', []);
    expect(s.chars).toEqual([]);
    expect(s.preparing).toBe(false);
  });
  it('session 記下客製化課次供成績單顯示', () => {
    const scope = collectCustomScope(index, 'kangxuan', 3, '上', [1, 7]);
    const s = createSession('kangxuan', 3, '上', 'custom', { from: 1, to: 7 }, scope.chars, 42, [1, 7]);
    expect(s.exam).toBe('custom');
    expect(s.lessons).toEqual([1, 7]);
    expect(Object.keys(s.records).sort()).toEqual(['人', '地', '天', '雨', '風'].sort());
  });
});
