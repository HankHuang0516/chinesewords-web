// 看板 #286：翰林 5 年級內容資料檔（#239 來源表 vs 課檔、例句 #252、
// 測驗 #264、故事+聽寫 #277）全數檢查，並證明故意缺字/錯注音/重複 id
// 會失敗（抽樣不算過）。本片未接共用 index/catalog/UI。
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateHanlinG5Content } from '../scripts/check-hanlin-g5-content.mjs';

const readJson = (rel: string) => JSON.parse(readFileSync(rel, 'utf-8'));

function loadAll() {
  const source = readJson('data/expansion/hanlin-g5-source.json');
  const lessons: Record<string, unknown> = {};
  for (const L of source.lessons) lessons[L.id] = readJson(`public/content/${L.id}.json`);
  return { source, lessons };
}

describe('board286 hanlin g5 content', () => {
  it('24 課逐筆與來源一致（書寫440/認讀0/不重複439/語詞338）', () => {
    const { errors, stats } = validateHanlinG5Content(loadAll());
    expect(errors).toEqual([]);
    expect(stats).toMatchObject({
      lessons: 24,
      write: 440,
      recognize: 0,
      occurrences: 440,
      uniqueChars: 439,
      words: 338,
      zhuyinChecked: 440,
      examples: 778,
      quizzes: 826,
      stories: 24,
      dictation: 778,
    });
  });

  it('故意缺一字會失敗', () => {
    const input = loadAll();
    const lesson = input.lessons['hanlin-g5-a-l01'] as { chars: unknown[] };
    lesson.chars.splice(0, 1);
    const { errors } = validateHanlinG5Content(input);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('故意改錯注音會失敗', () => {
    const input = loadAll();
    const lesson = input.lessons['hanlin-g5-a-l01'] as { chars: { zhuyin: string }[] };
    lesson.chars[0].zhuyin = 'ㄅㄚ';
    const { errors } = validateHanlinG5Content(input);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('故意重複 id 會失敗', () => {
    const input = loadAll();
    const lesson = input.lessons['hanlin-g5-a-l01'] as {
      dictation: { id: string }[];
      story: { id: string };
    };
    lesson.dictation[0].id = lesson.story.id;
    const { errors } = validateHanlinG5Content(input);
    expect(errors.some((e) => e.includes('id 重複'))).toBe(true);
  });

  it('故意少一課會失敗', () => {
    const input = loadAll();
    delete input.lessons['hanlin-g5-b-l12'];
    const { errors } = validateHanlinG5Content(input);
    expect(errors.length).toBeGreaterThan(0);
  });
});
