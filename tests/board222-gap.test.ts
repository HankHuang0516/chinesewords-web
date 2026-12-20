import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { migrate, emptyProgress, lessonQuizStarTotal } from '../src/progress/progress';
import { totalQuizStars } from '../src/support/lesson-access';
import { searchLessons } from '../src/data/catalog';

// 看板 #222 整合缺口重現→複驗（同一組斷言，修前紅、修後綠）
describe('#222 缺口', () => {
  it('壞形狀存檔不閃退：chars 字串、quizStars 陣列', () => {
    const p = migrate({ version: 1, chars: 'oops', quizStars: [1, 2] });
    expect(p.chars).toEqual({});
    expect(p.quizStars).toEqual({});
    expect(() => lessonQuizStarTotal(p, 'k1-00')).not.toThrow();
  });

  it('壞形狀逐欄正規化，合法值保留', () => {
    const p = migrate({
      version: 1,
      chars: { 'k1-00': { 一: { learnedAt: 'x', writeCount: 'bad', mistakes: -2, lastPracticedAt: 5 }, 二: 'oops' }, bad: 'oops' },
      quizStars: { 'k1-00': [3, 'x', -1, Number.NaN, 2], bad: 5 },
      quizMistakes: [{ lessonId: 'k1-00', quizIndex: 0, itemIndex: 0, chose: '一', at: 'x' }, 'oops', { lessonId: 3 }],
      storyRead: { 'k1-00': true, x: 'yes' },
      guidesSeen: { a: true, b: 1 },
      totalSeconds: 'bad',
    });
    expect(p.chars['k1-00']['一']).toEqual({ learnedAt: 'x', writeCount: 0, mistakes: 0, lastPracticedAt: '' });
    expect(p.chars['k1-00']['二']).toBeUndefined();
    expect(p.quizStars).toEqual({ 'k1-00': [3, 0, 0, 0, 2] });
    expect(p.quizMistakes).toHaveLength(1);
    expect(p.storyRead).toEqual({ 'k1-00': true });
    expect(p.guidesSeen).toEqual({ a: true });
    expect(p.totalSeconds).toBe(0);
  });

  it('orphan 課星數不計入總星（預期 2）', () => {
    const p = { ...emptyProgress(), quizStars: { 'k1-00': [2], 'no-such-lesson': [3, 3] } };
    expect(totalQuizStars(p, ['k1-00'])).toBe(2);
  });

  it('搜尋命中字／詞／課名', () => {
    const lessons = [
      { lessonId: 'a', title: '小鎮招牌', chars: '鎮牌', words: '小鎮 招牌' },
      { lessonId: 'b', title: '海邊', chars: '海浪', words: '海邊 波浪' },
    ];
    expect(searchLessons(lessons, '鎮').map((l) => l.lessonId)).toEqual(['a']);
    expect(searchLessons(lessons, '波浪').map((l) => l.lessonId)).toEqual(['b']);
    expect(searchLessons(lessons, '海邊').map((l) => l.lessonId)).toEqual(['b']);
  });

  it('首頁接搜尋與年級選中態（接線檢查）', () => {
    const home = readFileSync(new URL('../src/screens/Home.tsx', import.meta.url), 'utf8');
    expect(home).toContain('data-testid="home-search"');
    expect(home).toContain('searchLessons');
    expect(home).toContain('aria-pressed={selectedGrade === g.grade}');
    expect(home).toContain('scrollIntoView');
  });
});
