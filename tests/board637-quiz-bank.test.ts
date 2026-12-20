// 看板 #637：quizBank 接上 runtime。24 冊逐冊對帳：
// 小測驗 6072 + 題庫 2796 = runtime 可達 8868；公式基準 7879，
// 修前差 -1807，接上後 +989（題庫含注音/聽寫/拼詞/拼句等公式外題型），未解釋 0。
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { quizBankChoices, runtimeQuizCount } from '../src/data/quiz-bank';
import { buildStations } from '../src/screens/LessonMap';
import type { Lesson } from '../src/data/types';

const EXPECTED: Record<string, [number, number]> = {
  'hanlin-g1-a': [105, 0], 'hanlin-g1-b': [235, 0],
  'hanlin-g2-a': [330, 0], 'hanlin-g2-b': [295, 0],
  'hanlin-g3-a': [205, 314], 'hanlin-g3-b': [240, 360],
  'hanlin-g4-a': [240, 317], 'hanlin-g4-b': [240, 311],
  'hanlin-g5-a': [418, 0], 'hanlin-g5-b': [408, 0],
  'hanlin-g6-a': [240, 393], 'hanlin-g6-b': [175, 311],
  'nani-g1-a': [130, 0], 'nani-g1-b': [275, 0],
  'nani-g2-a': [245, 0], 'nani-g2-b': [240, 0],
  'nani-g3-a': [313, 0], 'nani-g3-b': [286, 0],
  'nani-g4-a': [323, 0], 'nani-g4-b': [331, 0],
  'nani-g5-a': [216, 397], 'nani-g5-b': [212, 393],
  'nani-g6-a': [215, 0], 'nani-g6-b': [155, 0],
};

function loadLessons(): Lesson[] {
  return readdirSync('public/content')
    .filter((f) => /^(hanlin|nani)-g\d-[ab]-l\d+\.json$/.test(f))
    .sort()
    .map((f) => JSON.parse(readFileSync(`public/content/${f}`, 'utf-8')) as Lesson);
}

export function bankErrors(lesson: Lesson): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const item of lesson.quizBank ?? []) {
    if (!item.id || seen.has(item.id)) errors.push(`${lesson.id} quizBank id 重複/缺 ${item.id}`);
    seen.add(item.id);
    if (!item.type || !item.stem || !item.answer) errors.push(`${item.id} 缺 type/stem/answer`);
    const choices = quizBankChoices(lesson, item);
    if (choices.length !== 4) errors.push(`${item.id} 選項 ${choices.length} != 4`);
    if (new Set(choices).size !== choices.length) errors.push(`${item.id} 選項重複`);
    if (!choices.includes(item.answer)) errors.push(`${item.id} 答案不在選項內`);
  }
  return errors;
}

describe('board637 quizBank runtime', () => {
  it('24 冊逐冊對帳：6072 + 2796 = 8868，未解釋 0', () => {
    const books: Record<string, [number, number]> = {};
    for (const lesson of loadLessons()) {
      const book = lesson.id.replace(/-l\d+$/, '');
      books[book] ??= [0, 0];
      books[book][0] += lesson.quizzes.reduce((n, q) => n + q.items.length, 0);
      books[book][1] += lesson.quizBank?.length ?? 0;
    }
    expect(books).toEqual(EXPECTED);
    const runtime = Object.values(books).reduce((n, [q]) => n + q, 0);
    const bank = Object.values(books).reduce((n, [, b]) => n + b, 0);
    expect(runtime).toBe(6072);
    expect(bank).toBe(2796);
    expect(runtime + bank).toBe(8868);
    expect(runtime - 7879).toBe(-1807);
  });

  it('2796 題全部可作答：4 選項、不重複、答案在選項內', () => {
    const lessons = loadLessons();
    expect(lessons.flatMap(bankErrors)).toEqual([]);
    expect(lessons.reduce((n, l) => n + runtimeQuizCount(l), 0)).toBe(8868);
  });

  it('有 quizBank 的課有題庫挑戰站點，無題庫的課沒有', () => {
    for (const lesson of loadLessons()) {
      const kinds = buildStations(lesson).map((s) => s.kind);
      expect(kinds.includes('quizBank')).toBe(Boolean(lesson.quizBank?.length));
      expect(kinds[kinds.length - 1]).toBe('story');
    }
  });

  it('故意改錯一題答案會失敗，還原通過', () => {
    const lesson = loadLessons().find((l) => l.quizBank?.length)!;
    const broken = structuredClone(lesson);
    broken.quizBank![0].answer = '不存在的答案';
    broken.quizBank![0].options = ['甲', '乙', '丙', '丁'];
    expect(bankErrors(broken).length).toBeGreaterThan(0);
    expect(bankErrors(lesson)).toEqual([]);
  });
});
