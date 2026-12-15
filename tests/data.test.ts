import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { readyLessons, type Lesson, type LessonIndex } from '../src/data/types';

const index = JSON.parse(readFileSync('public/content/index.json', 'utf-8')) as LessonIndex;
const ready = readyLessons(index);
const lessons = ready.map((l) => JSON.parse(readFileSync(`public/${l.file}`, 'utf-8')) as Lesson);

// 教育部《國語注音符號手冊》聲符／韻符說明表的筆畫數（全 37 個，逐個對過分步圖）
const MOE_STROKES: Record<string, number> = { ㄅ: 1, ㄆ: 2, ㄇ: 2, ㄧ: 1, ㄚ: 3, ㄊ: 3, ㄉ: 2, ㄨ: 2, ㄠ: 3, ㄝ: 3, ㄌ: 2,
  ㄏ: 2, ㄩ: 2, ㄢ: 2, ㄈ: 2, ㄋ: 1, ㄐ: 2, ㄓ: 4, ㄘ: 2,
  ㄜ: 2, ㄟ: 1, ㄒ: 2, ㄔ: 3, ㄕ: 3, ㄗ: 2, ㄤ: 3, ㄍ: 2,
  ㄛ: 2, ㄞ: 3, ㄡ: 2, ㄑ: 1, ㄖ: 4, ㄥ: 1, ㄎ: 2, ㄙ: 2, ㄣ: 1, ㄦ: 2 };

describe('幼稚園ㄅㄆㄇ 教材', () => {
  it('第 1～10 關都可以玩', () => {
    expect(ready.map((l) => l.id)).toEqual(Array.from({ length: 10 }, (_, i) => `bpmf-${String(i + 1).padStart(2, '0')}`));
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
        // 每個符號先播教育部錄音（[[audio/bpmf/sym-<key>.mp3]]），檔案要真的在
        const clip = /^\[\[(audio\/bpmf\/sym-[a-z0-9]+\.mp3)\]\]/.exec(c.say);
        expect(clip, c.char).toBeTruthy();
        expect(existsSync(`public/${clip![1]}`), clip![1]).toBe(true);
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
