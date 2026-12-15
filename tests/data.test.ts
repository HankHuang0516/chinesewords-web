import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { readyLessons, type Lesson, type LessonIndex } from '../src/data/types';

const index = JSON.parse(readFileSync('public/content/index.json', 'utf-8')) as LessonIndex;
const ready = readyLessons(index);
const lessons = ready.map((l) => JSON.parse(readFileSync(`public/${l.file}`, 'utf-8')) as Lesson);

// 教育部注音符號說明的筆畫數（第 1 關用到的三個）
const MOE_STROKES: Record<string, number> = { ㄅ: 1, ㄆ: 2, ㄇ: 2 };

describe('幼稚園ㄅㄆㄇ 教材', () => {
  it('第 1 關可以玩，其他關顯示準備中', () => {
    expect(ready.map((l) => l.id)).toEqual(['bpmf-01']);
    for (const g of index.grades) for (const t of g.terms) for (const l of t.lessons) {
      if (l.ready) expect(l.file, l.id).toBeTruthy();
    }
  });

  it('每個符號的筆畫數照教育部，筆順資料的筆數一致', () => {
    for (const lesson of lessons) {
      expect(lesson.groups.flat()).toEqual(lesson.chars.map((c) => c.char));
      for (const c of lesson.chars) {
        expect(c.strokeCount, c.char).toBe(MOE_STROKES[c.char]);
        expect(c.hanziWriter.strokes.length, c.char).toBe(c.strokeCount);
        expect(c.hanziWriter.medians.length, c.char).toBe(c.strokeCount);
        for (const m of c.hanziWriter.medians) {
          expect(m.length).toBeGreaterThan(1);
          for (const [x, y] of m) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(1024); expect(y).toBeGreaterThanOrEqual(-124); expect(y).toBeLessThanOrEqual(900); }
        }
        expect(c.say.length).toBeGreaterThan(0);
      }
    }
  });

  it('小測驗：答案在選項裡，題目有要念的話', () => {
    for (const lesson of lessons) for (const q of lesson.quizzes) {
      expect(q.items.length).toBeGreaterThanOrEqual(3);
      for (const it of q.items) {
        expect(it.options).toContain(it.answer);
        expect(new Set(it.options).size).toBe(it.options.length);
        expect(it.ruby[it.blank].c).toBe(it.answer);
        expect(it.say).toBeTruthy();
      }
    }
  });
});
