import { describe, expect, it } from 'vitest';
import { splitZhuyin } from '../src/components/Ruby';
import { hitSlot, seededShuffle } from '../src/components/TileBoard';
import {
  emptyProgress,
  isLearned,
  markLearned,
  migrate,
  recordWriting,
} from '../src/progress/progress';
import { buildStations } from '../src/screens/LessonMap';
import type { Lesson } from '../src/data/types';

describe('注音拆解', () => {
  it('聲調分開', () => {
    expect(splitZhuyin('ㄕㄡˇ')).toEqual({ letters: ['ㄕ', 'ㄡ'], tone: 'ˇ', light: false });
    expect(splitZhuyin('ㄆㄞ')).toEqual({ letters: ['ㄆ', 'ㄞ'], tone: null, light: false });
  });
  it('輕聲點在上面', () => {
    expect(splitZhuyin('˙ㄉㄜ')).toEqual({ letters: ['ㄉ', 'ㄜ'], tone: '˙', light: true });
  });
});

describe('拖放命中', () => {
  const rects = [
    { left: 0, top: 0, right: 80, bottom: 80 },
    { left: 100, top: 0, right: 180, bottom: 80 },
    null,
  ];
  it('點在格子裡', () => {
    expect(hitSlot(40, 40, rects)).toBe(0);
    expect(hitSlot(140, 40, rects)).toBe(1);
  });
  it('寬容範圍內也算', () => {
    expect(hitSlot(90, 40, rects)).toBe(0);
  });
  it('外面不算', () => {
    expect(hitSlot(300, 300, rects)).toBe(-1);
  });
  it('洗牌穩定', () => {
    expect(seededShuffle([1, 2, 3, 4], '拍手')).toEqual(seededShuffle([1, 2, 3, 4], '拍手'));
    expect([...seededShuffle([1, 2, 3, 4], 'x')].sort()).toEqual([1, 2, 3, 4]);
  });
});

describe('進度', () => {
  it('標記學完與寫字紀錄', () => {
    let p = emptyProgress();
    p = recordWriting(p, 'k1-01', '拍', 2);
    expect(isLearned(p, 'k1-01', '拍')).toBe(false);
    p = markLearned(p, 'k1-01', '拍');
    expect(isLearned(p, 'k1-01', '拍')).toBe(true);
    expect(p.chars['k1-01']['拍'].writeCount).toBe(1);
    expect(p.chars['k1-01']['拍'].mistakes).toBe(2);
  });
  it('舊格式或壞資料不卡住', () => {
    expect(migrate(null).version).toBe(1);
    expect(migrate({ version: 99 }).chars).toEqual({});
    expect(migrate({ version: 1, chars: { a: {} } }).quizStars).toEqual({});
  });
});

describe('地圖站點', () => {
  it('每段後有測驗、終點故事書', () => {
    const lesson = {
      groups: [['拍', '手'], ['左']],
    } as Lesson;
    expect(buildStations(lesson).map((s) => s.kind)).toEqual([
      'char',
      'char',
      'quiz',
      'char',
      'quiz',
      'story',
    ]);
  });
});
