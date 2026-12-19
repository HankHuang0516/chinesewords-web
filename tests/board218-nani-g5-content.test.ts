// 看板 #218 第一片：南一 5 年級內容資料檔（#238 來源表 vs 課檔、例句 #251、
// 測驗 #263、故事+聽寫 #276、部首/筆畫 #267）全數檢查，並證明故意缺字/
// 錯注音/重複 id/缺一課會失敗（抽樣不算過）。本片未接共用 index/catalog/UI。
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateNaniG5Content } from '../scripts/check-nani-g5-content.mjs';

const readJson = (rel: string) => JSON.parse(readFileSync(rel, 'utf-8'));

function loadAll() {
  const source = readJson('data/expansion/nani-g5-source.json');
  const lessons: Record<string, unknown> = {};
  for (const L of source.lessons) lessons[L.id] = readJson(`public/content/${L.id}.json`);
  return { source, lessons };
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
      quizzes: 790,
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

  it('故意少一課會失敗', () => {
    const input = loadAll();
    delete input.lessons['nani-g5-b-l12'];
    const { errors } = validateNaniG5Content(input);
    expect(errors.length).toBeGreaterThan(0);
  });
});
