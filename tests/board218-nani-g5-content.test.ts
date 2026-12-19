// 看板 #218：南一 5 年級內容資料檔＋接線（#238 來源表 vs 課檔、例句 #251、
// app 測驗格式+quizBank #263、故事+聽寫 #276、部首/筆畫 #267、glyph
// hanzi-writer-data、index/books 本年級條目）全數檢查，並證明故意缺字/
// 錯注音/重複 id/缺一課/改 blank/刪 quizBank/標 open 會失敗（抽樣不算過）。
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateNaniG5Content } from '../scripts/check-nani-g5-content.mjs';

const readJson = (rel: string) => JSON.parse(readFileSync(rel, 'utf-8'));

function loadAll() {
  const source = readJson('data/expansion/nani-g5-source.json');
  const lessons: Record<string, unknown> = {};
  for (const L of source.lessons) lessons[L.id] = readJson(`public/content/${L.id}.json`);
  return {
    source,
    lessons,
    index: readJson('public/content/index.json'),
    books: readJson('data/expansion/books.json'),
  };
}

describe('board218 nani g5 content', () => {
  it('24 課逐筆與來源一致（書寫428/認讀0/不重複428/語詞314）', () => {
    const { errors, stats } = validateNaniG5Content(loadAll());
    expect(errors).toEqual([]);
    expect(stats).toMatchObject({
      lessons: 24,
      write: 428,
      recognize: 0,
      occurrences: 428,
      uniqueChars: 428,
      words: 314,
      zhuyinChecked: 428,
      examples: 742,
      quizzes: 428,
      quizGroups: 119,
      quizBank: 790,
      glyphCovered: 426,
      glyphMissing: 2,
      stories: 24,
      dictation: 742,
      ids: 2298,
      radicalNull: 0,
    });
  });

  it('故意缺一字會失敗', () => {
    const input = loadAll();
    const lesson = input.lessons['nani-g5-a-l01'] as { chars: unknown[] };
    lesson.chars.splice(0, 1);
    const { errors } = validateNaniG5Content(input);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('故意改錯注音會失敗', () => {
    const input = loadAll();
    const lesson = input.lessons['nani-g5-a-l01'] as { chars: { zhuyin: string }[] };
    lesson.chars[0].zhuyin = 'ㄅㄚ';
    const { errors } = validateNaniG5Content(input);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('故意重複 id 會失敗', () => {
    const input = loadAll();
    const lesson = input.lessons['nani-g5-a-l01'] as {
      dictation: { id: string }[];
      story: { id: string };
    };
    lesson.dictation[0].id = lesson.story.id;
    const { errors } = validateNaniG5Content(input);
    expect(errors.some((e) => e.includes('id 重複'))).toBe(true);
  });

  it('故意改測驗 blank 位置會失敗', () => {
    const input = loadAll();
    const lesson = input.lessons['nani-g5-a-l01'] as {
      quizzes: { items: { blank: number }[] }[];
    };
    lesson.quizzes[0].items[0].blank = 0;
    const { errors } = validateNaniG5Content(input);
    expect(errors.some((e) => e.includes('blank'))).toBe(true);
  });

  it('故意刪 quizBank 一題 id 重複/缺題庫會失敗', () => {
    const input = loadAll();
    const lesson = input.lessons['nani-g5-a-l01'] as { quizBank: unknown[] };
    lesson.quizBank = [];
    const { errors } = validateNaniG5Content(input);
    expect(errors.some((e) => e.includes('quizBank'))).toBe(true);
  });

  it('故意把南一課標 ready 會失敗（資產未齊；年級 open 由翰林5帶動）', () => {
    const input = loadAll();
    const index = input.index as { grades: { grade: number; terms: { lessons: { id: string; ready: boolean }[] }[] }[] };
    const entry = index.grades.find((g) => g.grade === 5)!.terms
      .flatMap((term) => term.lessons).find((l) => l.id === 'nani-g5-a-l01')!;
    entry.ready = true;
    const { errors } = validateNaniG5Content(input);
    expect(errors.some((e) => e.includes('不得 ready'))).toBe(true);
  });

  it('故意少一課會失敗', () => {
    const input = loadAll();
    delete input.lessons['nani-g5-b-l12'];
    const { errors } = validateNaniG5Content(input);
    expect(errors.length).toBeGreaterThan(0);
  });
});
